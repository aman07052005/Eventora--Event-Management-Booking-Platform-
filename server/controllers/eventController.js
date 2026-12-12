const Event = require('../models/Event');
const Booking = require('../models/Booking');
const mongoose = require('mongoose');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getEvents = async (req, res) => {
    try {
        const filters = {};
        filters.status = 'scheduled';
        if (req.query.category) filters.category = req.query.category;
        if (req.query.search) {
            const search = escapeRegex(String(req.query.search).slice(0, 100));
            filters.$or = [
                { title: { $regex: search, $options: 'i' } },
                { location: { $regex: search, $options: 'i' } }
            ];
        }

        const events = await Event.find(filters).populate('createdBy', 'name');
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.getEventById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
        const event = await Event.findById(req.params.id).populate('createdBy', 'name');
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, ticketPrice, image, organizer, venue, city, endDate } = req.body;
        if (!title?.trim() || !description?.trim() || !location?.trim() || !category?.trim() || !date) {
            return res.status(400).json({ message: 'Title, description, date, location, and category are required' });
        }
        const parsedDate = new Date(date);
        const parsedEndDate = endDate ? new Date(endDate) : new Date(new Date(date).getTime() + 3 * 60 * 60 * 1000);
        const seats = Number(totalSeats);
        const price = Number(ticketPrice ?? 0);
        if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) return res.status(400).json({ message: 'Event date must be in the future' });
        if (Number.isNaN(parsedEndDate.getTime()) || parsedEndDate <= parsedDate) return res.status(400).json({ message: 'Event end time must be after its start time' });
        if (!Number.isInteger(seats) || seats < 1 || !Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Seats must be a positive whole number and price cannot be negative' });
        const event = await Event.create({
            title: title.trim(), description: description.trim(), date: parsedDate,
            endDate: parsedEndDate,
            location: location.trim(), category: category.trim(), totalSeats: seats,
            venue: (venue || location.split(',')[0]).trim(),
            city: (city || location.split(',').at(-1)).trim(),
            organizer: (organizer || 'Eventora organizer').trim(),
            availableSeats: seats,
            ticketPrice: price,
            image: image || '',
            createdBy: req.user.id
        });
        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.updateEvent = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
        const allowed = ['title', 'description', 'date', 'endDate', 'location', 'venue', 'city', 'organizer', 'category', 'totalSeats', 'ticketPrice', 'image', 'status'];
        const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
        if (updates.totalSeats !== undefined) {
            const seats = Number(updates.totalSeats);
            const current = await Event.findById(req.params.id);
            if (!current) return res.status(404).json({ message: 'Event not found' });
            const reserved = current.totalSeats - current.availableSeats;
            if (!Number.isInteger(seats) || seats < reserved || seats < 1) return res.status(400).json({ message: 'Capacity cannot be below seats already reserved' });
            updates.totalSeats = seats;
            updates.availableSeats = seats - reserved;
        }
        if (updates.ticketPrice !== undefined) {
            updates.ticketPrice = Number(updates.ticketPrice);
            if (!Number.isFinite(updates.ticketPrice) || updates.ticketPrice < 0) return res.status(400).json({ message: 'Ticket price cannot be negative' });
        }
        if (updates.date !== undefined) {
            updates.date = new Date(updates.date);
            if (Number.isNaN(updates.date.getTime())) return res.status(400).json({ message: 'Enter a valid event date' });
        }
        if (updates.endDate !== undefined) {
            updates.endDate = new Date(updates.endDate);
            if (Number.isNaN(updates.endDate.getTime()) || updates.endDate <= (updates.date || new Date())) return res.status(400).json({ message: 'End time must be after the event start time' });
        }
        if (updates.status !== undefined && !['scheduled', 'cancelled'].includes(updates.status)) return res.status(400).json({ message: 'Invalid event status' });
        const event = await Event.findByIdAndUpdate(req.params.id, updates, { returnDocument: 'after', runValidators: true });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
        const bookingCount = await Booking.countDocuments({ eventId: req.params.id });
        if (bookingCount > 0) return res.status(409).json({ message: 'Events with booking history cannot be deleted. Cancel the event to preserve its history.' });
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};
