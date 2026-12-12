const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { sendBookingEmail } = require('../utils/email');
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const { issueForBooking } = require('./experienceController');
const { sendOneTimeCode, consumeOneTimeCode } = require('../utils/otpService');

exports.sendBookingOTP = async (req, res) => {
    try {
        const result = await sendOneTimeCode(req.user.email, 'event_booking');
        if (result.retryAfter) { res.setHeader('Retry-After', String(result.retryAfter)); return res.status(429).json({ message: `Please wait ${result.retryAfter} seconds before requesting another code.`, retryAfter: result.retryAfter }); }
        res.json({ message: 'OTP sent successfully' });
    } catch {
        res.status(503).json({ message: 'Could not send the verification email. Check the email configuration and try again.' });
    }
};

exports.bookEvent = async (req, res) => {
    try {
        const eventId = req.body.eventId;
        const quantity = Number(req.body.quantity ?? 1);
        const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';
        if (!mongoose.isValidObjectId(eventId) || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'A valid event and 6-digit OTP are required' });
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return res.status(400).json({ message: 'Ticket quantity must be a whole number from 1 to 10' });

        // Consume each verification code once and cap incorrect attempts.
        const validOTP = await consumeOneTimeCode(req.user.email, otp, 'event_booking');
        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP for booking' });
        }

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        if (event.date <= new Date() || event.status === 'cancelled') return res.status(400).json({ message: 'Bookings are closed for this event' });
        if (event.availableSeats <= 0) return res.status(400).json({ message: 'No seats available' });

        const existingBooking = await Booking.findOne({ userId: req.user.id, eventId });
        if (existingBooking && existingBooking.status !== 'cancelled') {
            return res.status(400).json({ message: 'Already booked or pending' });
        }

        const reservedEvent = await Event.findOneAndUpdate(
            { _id: eventId, availableSeats: { $gte: quantity }, date: { $gt: new Date() }, status: 'scheduled' },
            { $inc: { availableSeats: -quantity } },
            { returnDocument: 'after' }
        );
        if (!reservedEvent) return res.status(409).json({ message: 'This event is sold out or bookings have closed' });

        let booking;
        try {
            booking = await Booking.create({
                userId: req.user.id,
                eventId,
                quantity,
                status: 'pending',
                paymentStatus: 'not_paid',
                amount: event.ticketPrice * quantity
            });
        } catch (error) {
            await Event.updateOne({ _id: eventId, $expr: { $lte: ['$availableSeats', '$totalSeats'] } }, { $inc: { availableSeats: quantity } });
            throw error;
        }

        res.status(201).json({ message: 'Booking request submitted', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.confirmBooking = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid booking id' });
        const { paymentStatus } = req.body; // 'paid' or 'not_paid'
        const booking = await Booking.findById(req.params.id).populate('userId').populate('eventId');
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        if (!booking.eventId) return res.status(404).json({ message: 'Associated event no longer exists' });

        if (booking.status !== 'pending') return res.status(400).json({ message: 'Only pending bookings can be confirmed' });

        if (booking.eventId.date <= new Date() || booking.eventId.status === 'cancelled') return res.status(400).json({ message: 'Past or cancelled events cannot be confirmed' });
        if (paymentStatus && !['paid', 'not_paid'].includes(paymentStatus)) return res.status(400).json({ message: 'Invalid payment status' });

        const confirmed = await Booking.findOneAndUpdate(
            { _id: booking._id, status: 'pending' },
            { $set: { status: 'confirmed', approvedAt: new Date(), ...(paymentStatus ? { paymentStatus } : {}) } },
            { returnDocument: 'after' }
        ).populate('userId').populate('eventId');
        if (!confirmed) return res.status(409).json({ message: 'Booking has already changed' });

        await issueForBooking(confirmed);

        // Send email on admin confirmation
        await sendBookingEmail(confirmed.userId.email, confirmed.userId.name, confirmed.eventId.title);

        res.json({ message: 'Booking confirmed successfully', booking: confirmed });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.getMyBookings = async (req, res) => {
    try {
        const bookings = req.user.role === 'admin'
            ? await Booking.find().populate('eventId').populate('userId', 'name email').sort({ createdAt: -1 })
            : await Booking.find({ userId: req.user.id }).populate('eventId').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.rejectBooking = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid booking id' });
        const booking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'pending' },
            { $set: { status: 'rejected', rejectedAt: new Date() } },
            { returnDocument: 'after' }
        );
        if (!booking) return res.status(409).json({ message: 'Only a pending booking can be rejected' });
        await Event.updateOne(
            { _id: booking.eventId, $expr: { $lte: [{ $add: ['$availableSeats', booking.quantity || 1] }, '$totalSeats'] } },
            { $inc: { availableSeats: booking.quantity || 1 } }
        );
        res.json({ message: 'Booking rejected and reserved places released', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid booking id' });
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        if (booking.status === 'cancelled') return res.status(400).json({ message: 'Already cancelled' });
        if (!['pending', 'confirmed'].includes(booking.status)) return res.status(409).json({ message: 'This booking status cannot be cancelled' });
        const cancelled = await Booking.findOneAndUpdate(
            { _id: booking._id, status: booking.status },
            { $set: { status: 'cancelled', cancelledAt: new Date() } },
            { returnDocument: 'after' }
        );
        if (!cancelled || booking.status === 'cancelled') return res.status(409).json({ message: 'Booking has already changed' });

        await Ticket.updateMany({ bookingId: booking._id, status: { $ne: 'revoked' } }, { $set: { status: 'revoked', revokedAt: new Date() }, $unset: { tokenHash: '' } });

        const hadReservedSeat = booking.status === 'confirmed' || booking.status === 'pending';

        // Only restore the seat if it was actually confirmed and deducted
        if (hadReservedSeat) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                await Event.updateOne(
                    { _id: event._id, $expr: { $lte: [{ $add: ['$availableSeats', booking.quantity || 1] }, '$totalSeats'] } },
                    { $inc: { availableSeats: booking.quantity || 1 } }
                );
            }
        }

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};
