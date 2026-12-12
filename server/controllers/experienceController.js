const crypto = require('node:crypto');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Wishlist = require('../models/Wishlist');
const Waitlist = require('../models/Waitlist');

const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const validId = (value) => mongoose.isValidObjectId(value);

async function issueForBooking(booking) {
    if (booking.status !== 'confirmed') return [];
    const tickets = [];
    for (let seatIndex = 1; seatIndex <= booking.quantity; seatIndex += 1) {
        const ticketRef = `EV-${booking._id.toString().slice(-8).toUpperCase()}-${String(seatIndex).padStart(2, '0')}`;
        const ticket = await Ticket.findOneAndUpdate(
            { bookingId: booking._id, seatIndex },
            { $setOnInsert: { ticketRef, bookingId: booking._id, eventId: booking.eventId, userId: booking.userId, seatIndex, isDemo: Boolean(booking.demoId), status: 'issued' } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
        tickets.push(ticket);
    }
    return tickets;
}
exports.issueForBooking = issueForBooking;

exports.myTickets = async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user.id, status: 'confirmed' }).select('_id quantity eventId userId').lean();
        for (const booking of bookings) await issueForBooking(booking);
        const items = await Ticket.find({ userId: req.user.id }).select('-tokenHash').populate('eventId', 'title date endDate location venue city image category demoId').populate('bookingId', 'status bookedAt quantity demoId').sort({ issuedAt: -1 }).lean();
        res.json(items);
    } catch { res.status(500).json({ message: 'Could not load your digital tickets' }); }
};

exports.presentTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findOne({ _id: req.params.id, userId: req.user.id }).populate('eventId', 'title date endDate location venue city category demoId status').populate('bookingId', 'status demoId');
        if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
        if (ticket.bookingId?.status !== 'confirmed' || ticket.status === 'revoked' || ticket.eventId?.status === 'cancelled') return res.status(409).json({ message: 'This ticket is no longer valid' });
        const token = crypto.randomBytes(32).toString('base64url');
        ticket.tokenHash = hash(token);
        await ticket.save();
        const presentation = ticket.toJSON();
        delete presentation.tokenHash;
        const qrDataUrl = await QRCode.toDataURL(token, { width: 240, margin: 1, errorCorrectionLevel: 'M' });
        res.json({ ticket: presentation, verificationToken: token, qrDataUrl });
    } catch { res.status(500).json({ message: 'Could not prepare the ticket' }); }
};

exports.downloadTicketPdf = async (req, res) => {
    try {
        const ticket = await Ticket.findOne({ _id: req.params.id, userId: req.user.id }).populate('eventId', 'title date endDate location venue city demoId status').populate('bookingId', 'status demoId');
        if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
        if (ticket.bookingId?.status !== 'confirmed' || ticket.status === 'revoked' || ticket.eventId?.status === 'cancelled') return res.status(409).json({ message: 'This ticket is no longer valid' });
        const verificationToken = crypto.randomBytes(32).toString('base64url');
        ticket.tokenHash = hash(verificationToken);
        await ticket.save();
        const qr = await QRCode.toBuffer(verificationToken, { width: 300, margin: 1, errorCorrectionLevel: 'M' });
        const filename = `eventora-${ticket.ticketRef.toLowerCase()}.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        const pdf = new PDFDocument({ size: 'A5', margin: 34, info: { Title: `Eventora ticket ${ticket.ticketRef}`, Author: 'Eventora' } });
        pdf.pipe(res);
        pdf.rect(0, 0, 425, 120).fill('#19162f');
        pdf.fillColor('#c4b5fd').fontSize(10).text('EVENTORA  /  DIGITAL EVENT PASSPORT', 34, 34, { characterSpacing: 1.3 });
        pdf.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text(ticket.eventId?.title || 'Eventora event', 34, 56, { width: 350, height: 52, ellipsis: true });
        pdf.fillColor('#17152e').font('Helvetica-Bold').fontSize(13).text('ADMIT ONE', 34, 145);
        pdf.font('Helvetica').fontSize(10).fillColor('#475569');
        const localEventDate = ticket.eventId?.date ? new Date(ticket.eventId.date).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' }) + ' IST' : 'See event details';
        const details = [['DATE & TIME', localEventDate], ['VENUE', ticket.eventId?.venue || ticket.eventId?.location || 'See event details'], ['CITY', ticket.eventId?.city || 'India'], ['TICKET HOLDER', req.user.name || 'Event attendee'], ['BOOKING REFERENCE', String(ticket.bookingId?._id || ticket.bookingId)], ['TICKET REFERENCE', `${ticket.ticketRef} · Seat ${ticket.seatIndex}`], ['STATUS', ticket.status === 'checked_in' ? 'Checked in' : 'Confirmed']];
        let y = 176;
        for (const [label, value] of details) {
            pdf.font('Helvetica-Bold').fontSize(7).fillColor('#7c3aed').text(label, 34, y);
            pdf.font('Helvetica').fontSize(10).fillColor('#0f172a').text(String(value), 34, y + 11, { width: 245, height: 28, ellipsis: true });
            y += 38;
        }
        pdf.image(qr, 296, 176, { width: 92, height: 92 });
        pdf.font('Helvetica').fontSize(7).fillColor('#475569').text('Scan to verify', 296, 273, { width: 92, align: 'center' });
        pdf.rect(34, 440, 357, 1).fill('#ddd6fe');
        pdf.font('Helvetica').fontSize(8).fillColor('#64748b').text(ticket.isDemo ? 'Fictional demonstration ticket · No payment was processed' : 'Present this pass to event staff. Eventora does not process payment.', 34, 452, { width: 357, align: 'center' });
        pdf.end();
    } catch { if (!res.headersSent) res.status(500).json({ message: 'Could not create ticket PDF' }); else res.end(); }
};

exports.verifyTicket = async (req, res) => {
    try {
        const token = typeof req.body.token === 'string' ? req.body.token : '';
        const ticketRef = typeof req.body.ticketRef === 'string' ? req.body.ticketRef.trim().toUpperCase() : '';
        let ticket = token ? await Ticket.findOne({ tokenHash: hash(token) }) : await Ticket.findOne({ ticketRef });
        if (!ticket) return res.status(404).json({ valid: false, reason: 'invalid', message: 'Ticket not found or verification code is invalid' });
        if (req.body.eventId && String(ticket.eventId) !== String(req.body.eventId)) return res.status(409).json({ valid: false, reason: 'wrong_event', message: 'Ticket belongs to another event' });
        const [booking, event] = await Promise.all([Booking.findById(ticket.bookingId), Event.findById(ticket.eventId)]);
        if (!booking || booking.status !== 'confirmed' || ticket.status === 'revoked' || event?.status === 'cancelled') return res.status(409).json({ valid: false, reason: 'revoked', message: 'Booking or ticket is cancelled or revoked' });
        res.json({ valid: ticket.status === 'issued', alreadyCheckedIn: ticket.status === 'checked_in', ticket: { ticketRef: ticket.ticketRef, seatIndex: ticket.seatIndex, status: ticket.status, event: event && { title: event.title, date: event.date, venue: event.venue, city: event.city } } });
    } catch { res.status(500).json({ message: 'Could not verify ticket' }); }
};

exports.checkInTicket = async (req, res) => {
    try {
        const token = typeof req.body.token === 'string' ? req.body.token : '';
        const ticketRef = typeof req.body.ticketRef === 'string' ? req.body.ticketRef.trim().toUpperCase() : '';
        const filter = token ? { tokenHash: hash(token) } : { ticketRef };
        if (req.body.eventId) filter.eventId = req.body.eventId;
        const ticket = await Ticket.findOne(filter);
        if (!ticket) {
            const found = token ? null : await Ticket.findOne({ ticketRef });
            if (found && req.body.eventId && String(found.eventId) !== String(req.body.eventId)) return res.status(409).json({ valid: false, reason: 'wrong_event', message: 'Ticket belongs to another event' });
            if (found?.status === 'checked_in') return res.status(409).json({ valid: false, reason: 'already_checked_in', message: 'Ticket has already been checked in' });
            if (found?.status === 'revoked') return res.status(409).json({ valid: false, reason: 'revoked', message: 'Ticket has been revoked' });
            return res.status(404).json({ valid: false, reason: 'invalid', message: 'Ticket reference or verification code is invalid' });
        }
        if (ticket.status === 'checked_in') return res.status(409).json({ valid: false, reason: 'already_checked_in', message: 'Ticket has already been checked in' });
        if (ticket.status === 'revoked') return res.status(409).json({ valid: false, reason: 'revoked', message: 'Ticket has been revoked' });
        const booking = await Booking.findOne({ _id: ticket.bookingId, status: 'confirmed' });
        const event = await Event.findOne({ _id: ticket.eventId, status: 'scheduled' });
        if (!booking || !event) return res.status(409).json({ valid: false, message: 'Cancelled bookings and events cannot be checked in' });
        const now = new Date();
        const opens = new Date(event.date.getTime() - 12 * 60 * 60 * 1000);
        const closes = new Date((event.endDate || event.date).getTime() + 3 * 60 * 60 * 1000);
        if (now < opens || now > closes) return res.status(409).json({ valid: false, reason: 'outside_window', message: 'Check-in is available from 12 hours before the event until 3 hours after it ends' });
        const checked = await Ticket.findOneAndUpdate({ _id: ticket._id, status: 'issued' }, { $set: { status: 'checked_in', checkedInAt: now } }, { returnDocument: 'after' });
        if (!checked) return res.status(409).json({ valid: false, message: 'Ticket has already been checked in' });
        res.json({ valid: true, ticketRef: checked.ticketRef, checkedInAt: checked.checkedInAt, event: event.title });
    } catch { res.status(500).json({ message: 'Could not check in ticket' }); }
};

exports.wishlist = async (req, res) => {
    try {
        const items = await Wishlist.find({ userId: req.user.id }).populate('eventId', 'title date city location category image ticketPrice availableSeats status demoId').sort({ createdAt: -1 }).lean();
        res.json(items);
    } catch { res.status(500).json({ message: 'Could not load wishlist' }); }
};

exports.addWishlist = async (req, res) => {
    try {
        if (!validId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
        const event = await Event.findOne({ _id: req.params.eventId, status: 'scheduled', date: { $gt: new Date() } });
        if (!event) return res.status(404).json({ message: 'Upcoming event not found' });
        const item = await Wishlist.findOneAndUpdate({ userId: req.user.id, eventId: event._id }, { $setOnInsert: { userId: req.user.id, eventId: event._id } }, { upsert: true, returnDocument: 'after' });
        res.status(200).json({ message: 'Saved to your wishlist', item });
    } catch (error) { if (error.code === 11000) return res.json({ message: 'Already saved' }); res.status(500).json({ message: 'Could not save event' }); }
};

exports.removeWishlist = async (req, res) => {
    try {
        if (!validId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
        await Wishlist.deleteOne({ userId: req.user.id, eventId: req.params.eventId });
        res.json({ message: 'Removed from your wishlist' });
    } catch { res.status(500).json({ message: 'Could not remove event' }); }
};

exports.myWaitlist = async (req, res) => {
    try { res.json(await Waitlist.find({ userId: req.user.id, status: 'active' }).populate('eventId', 'title date city location category image ticketPrice availableSeats status').sort({ joinedAt: 1 }).lean()); }
    catch { res.status(500).json({ message: 'Could not load your waitlist' }); }
};

exports.joinWaitlist = async (req, res) => {
    try {
        if (!validId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
        const event = await Event.findOne({ _id: req.params.eventId, status: 'scheduled', date: { $gt: new Date() }, availableSeats: 0 });
        if (!event) return res.status(409).json({ message: 'Waitlists are available only for upcoming sold-out events' });
        const item = await Waitlist.findOneAndUpdate({ userId: req.user.id, eventId: event._id, status: 'active' }, { $setOnInsert: { userId: req.user.id, eventId: event._id, status: 'active', joinedAt: new Date() } }, { upsert: true, returnDocument: 'after' });
        res.json({ message: 'You joined the waitlist. A place is not guaranteed.', item });
    } catch (error) { if (error.code === 11000) return res.json({ message: 'You are already on this waitlist' }); res.status(500).json({ message: 'Could not join waitlist' }); }
};

exports.leaveWaitlist = async (req, res) => {
    try {
        if (!validId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
        await Waitlist.updateOne({ userId: req.user.id, eventId: req.params.eventId, status: 'active' }, { $set: { status: 'left', leftAt: new Date() } });
        res.json({ message: 'You left the waitlist' });
    } catch { res.status(500).json({ message: 'Could not leave waitlist' }); }
};

exports.adminWaitlists = async (req, res) => {
    try {
        const result = await Waitlist.aggregate([
            { $match: { status: 'active' } },
            { $group: { _id: '$eventId', people: { $sum: 1 }, firstJoined: { $min: '$joinedAt' } } },
            { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
            { $unwind: '$event' },
            { $project: { people: 1, firstJoined: 1, title: '$event.title', date: '$event.date', city: '$event.city', availableSeats: '$event.availableSeats' } },
            { $sort: { firstJoined: 1 } }
        ]);
        res.json(result);
    }
    catch { res.status(500).json({ message: 'Could not load waitlist demand' }); }
};

exports.adminTicketStats = async (req, res) => {
    try {
        const [events, recent] = await Promise.all([
            Ticket.aggregate([
                { $group: { _id: '$eventId', issued: { $sum: { $cond: [{ $ne: ['$status', 'revoked'] }, 1, 0] } }, checkedIn: { $sum: { $cond: [{ $eq: ['$status', 'checked_in'] }, 1, 0] } } } },
                { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
                { $unwind: '$event' },
                { $project: { eventId: '$_id', title: '$event.title', city: '$event.city', issued: 1, checkedIn: 1, remaining: { $subtract: ['$issued', '$checkedIn'] }, attendancePercent: { $cond: [{ $gt: ['$issued', 0] }, { $round: [{ $multiply: [{ $divide: ['$checkedIn', '$issued'] }, 100] }, 1] }, 0] } } },
                { $sort: { checkedIn: -1 } }, { $limit: 100 }
            ]),
            Ticket.find({ status: 'checked_in' }).sort({ checkedInAt: -1 }).limit(10).populate('eventId', 'title city').populate('userId', 'name').select('ticketRef seatIndex checkedInAt eventId userId').lean()
        ]);
        res.json({ events, recent, totals: { issued: events.reduce((sum, item) => sum + item.issued, 0), checkedIn: events.reduce((sum, item) => sum + item.checkedIn, 0), remaining: events.reduce((sum, item) => sum + item.remaining, 0) } });
    } catch { res.status(500).json({ message: 'Could not load verified attendance statistics' }); }
};

const csvCell = (value) => {
    let text = value == null ? '' : String(value);
    if (/^[\s]*[=+@\-\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
};

exports.exportAttendees = async (req, res) => {
    try {
        if (!validId(req.query.eventId)) return res.status(400).json({ message: 'Select a valid event before exporting' });
        const bookings = await Booking.find({ eventId: req.query.eventId }).sort({ bookedAt: 1 }).limit(2000).populate('eventId', 'title').populate('userId', 'name isDemo').lean();
        const bookingIds = bookings.map((booking) => booking._id);
        const tickets = await Ticket.find({ bookingId: { $in: bookingIds } }).select('ticketRef bookingId seatIndex status checkedInAt').lean();
        const byBooking = new Map();
        for (const ticket of tickets) { const key = String(ticket.bookingId); byBooking.set(key, [...(byBooking.get(key) || []), ticket]); }
        const headers = ['Booking reference','Ticket reference','Attendee','Ticket quantity','Booking status','Ticket status','Check-in status','Checked in at','Dataset'];
        const rows = [headers, ...bookings.flatMap((booking) => {
            const ownedTickets = byBooking.get(String(booking._id)) || [];
            const entries = ownedTickets.length ? ownedTickets : [null];
            return entries.map((ticket) => [String(booking._id), ticket?.ticketRef, booking.userId?.name, booking.quantity, booking.status, ticket?.status || 'not issued', ticket?.status === 'checked_in' ? 'checked in' : 'not checked in', ticket?.checkedInAt?.toISOString(), booking.userId?.isDemo ? 'fictional demo' : 'account']);
        })];
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="eventora-attendees-${req.query.eventId}.csv"`);
        res.send(`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`);
    } catch { res.status(500).json({ message: 'Could not export attendee records' }); }
};
