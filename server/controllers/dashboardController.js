const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');

const PAGE_SIZE_DEFAULT = 12;
const PAGE_SIZE_MAX = 50;
const safePage = (value) => Math.max(1, Math.min(100000, Number.parseInt(value, 10) || 1));
const safeLimit = (value) => Math.max(1, Math.min(PAGE_SIZE_MAX, Number.parseInt(value, 10) || PAGE_SIZE_DEFAULT));
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const eventStatus = (event, now = new Date()) => event.status === 'cancelled' ? 'cancelled' : event.date <= now ? 'completed' : event.availableSeats <= 0 ? 'sold_out' : 'upcoming';
const validStatuses = ['pending', 'confirmed', 'cancelled', 'rejected'];

function getDateRange(range) {
    const days = { '7d': 7, '30d': 30, '90d': 90, '6m': 183 }[range];
    if (range !== 'all' && !days) return null;
    return days ? new Date(Date.now() - days * 86400000) : null;
}

exports.userOverview = async (req, res) => {
    try {
        const now = new Date();
        const bookings = await Booking.find({ userId: req.user.id }).populate('eventId', 'title date endDate location venue city image category availableSeats totalSeats ticketPrice status').sort({ bookedAt: -1 }).lean();
        const completeEvent = (event) => event && event.status !== 'cancelled';
        const countByStatus = (status) => bookings.filter((booking) => booking.status === status).length;
        const activeUpcoming = bookings.filter((booking) => ['pending', 'confirmed'].includes(booking.status) && completeEvent(booking.eventId) && booking.eventId.date > now);
        const next = [...activeUpcoming].sort((a, b) => a.eventId.date - b.eventId.date)[0];
        const completed = bookings.filter((booking) => booking.status === 'confirmed' && completeEvent(booking.eventId) && booking.eventId.date <= now).length;
        res.json({
            metrics: {
                upcomingEvents: activeUpcoming.length,
                confirmedBookings: countByStatus('confirmed'),
                pendingBookings: countByStatus('pending'),
                completedBookings: completed,
                cancelledBookings: countByStatus('cancelled'),
                rejectedBookings: countByStatus('rejected'),
                confirmedBookingValue: bookings.filter((booking) => booking.status === 'confirmed').reduce((sum, booking) => sum + booking.amount, 0)
            },
            nextEvent: next || null,
            recentBookings: bookings.slice(0, 5)
        });
    } catch {
        res.status(500).json({ message: 'Could not load your dashboard' });
    }
};

exports.userBookings = async (req, res) => {
    try {
        const page = safePage(req.query.page);
        const limit = safeLimit(req.query.limit);
        const filter = { userId: req.user.id };
        if (req.query.status) {
            if (!validStatuses.includes(req.query.status)) return res.status(400).json({ message: 'Invalid booking status filter' });
            filter.status = req.query.status;
        }
        if (req.query.from || req.query.to) {
            const date = {};
            if (req.query.from) { const parsed = new Date(req.query.from); if (Number.isNaN(parsed.getTime())) return res.status(400).json({ message: 'Invalid start date' }); date.$gte = parsed; }
            if (req.query.to) { const parsed = new Date(req.query.to); if (Number.isNaN(parsed.getTime())) return res.status(400).json({ message: 'Invalid end date' }); date.$lte = parsed; }
            if (date.$gte && date.$lte && date.$gte > date.$lte) return res.status(400).json({ message: 'Start date must be before end date' });
            filter.bookedAt = date;
        }
        if (req.query.search) {
            const search = escapeRegex(String(req.query.search).slice(0, 100));
            const matchingEvents = await Event.find({ $or: [{ title: { $regex: search, $options: 'i' } }, { city: { $regex: search, $options: 'i' } }, { location: { $regex: search, $options: 'i' } }] }).distinct('_id');
            const matchingIds = mongoose.isValidObjectId(req.query.search) ? [req.query.search] : [];
            filter.$or = [{ eventId: { $in: matchingEvents } }, ...(matchingIds.length ? [{ _id: matchingIds[0] }] : [])];
        }
        const [items, total] = await Promise.all([
            Booking.find(filter).populate('eventId', 'title date endDate location venue city image category availableSeats totalSeats ticketPrice status').sort({ bookedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            Booking.countDocuments(filter)
        ]);
        res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
    } catch {
        res.status(500).json({ message: 'Could not load your bookings' });
    }
};

exports.userRecommendations = async (req, res) => {
    try {
        const history = await Booking.find({ userId: req.user.id }).populate('eventId', 'category city date status').select('eventId status').lean();
        const categoryScores = new Map();
        const cityScores = new Map();
        const exclude = new Set();
        for (const booking of history) {
            const event = booking.eventId;
            if (!event) continue;
            exclude.add(String(event._id));
            const weight = booking.status === 'confirmed' ? 3 : booking.status === 'pending' ? 2 : 1;
            if (event.category) categoryScores.set(event.category, (categoryScores.get(event.category) || 0) + weight);
            if (event.city) cityScores.set(event.city, (cityScores.get(event.city) || 0) + weight);
        }
        const now = new Date();
        const candidates = await Event.find({ date: { $gt: now }, availableSeats: { $gt: 0 }, status: 'scheduled', _id: { $nin: [...exclude].map((id) => new mongoose.Types.ObjectId(id)) } }).limit(200).lean();
        const ranked = candidates.map((event) => ({
            ...event,
            recommendationScore: (categoryScores.get(event.category) || 0) * 3 + (cityScores.get(event.city) || 0) * 2,
            recommendationReason: categoryScores.has(event.category) ? `Because you explored ${event.category}` : cityScores.has(event.city) ? `Popular in ${event.city}` : 'A good place to start exploring'
        })).sort((a, b) => b.recommendationScore - a.recommendationScore || new Date(a.date) - new Date(b.date)).slice(0, 6);
        res.json(ranked);
    } catch {
        res.status(500).json({ message: 'Could not load recommendations' });
    }
};

exports.adminOverview = async (req, res) => {
    try {
        const now = new Date();
        const [events, bookingCounts, bookingValue, users, bookingInventory] = await Promise.all([
            Event.find().select('date status totalSeats availableSeats ticketPrice title city').lean(),
            Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Booking.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: null, value: { $sum: '$amount' } } }]),
            User.countDocuments({ role: 'user' }),
            Booking.aggregate([{ $match: { status: { $in: ['confirmed', 'pending'] } } }, { $group: { _id: '$eventId', seats: { $sum: { $ifNull: ['$quantity', 1] } } } }])
        ]);
        const counts = Object.fromEntries(bookingCounts.map((entry) => [entry._id, entry.count]));
        const occupiedByEvent = new Map(bookingInventory.map((entry) => [String(entry._id), entry.seats]));
        const currentEvents = events.filter((event) => event.status !== 'cancelled');
        const capacity = currentEvents.reduce((sum, event) => sum + event.totalSeats, 0);
        const occupied = currentEvents.reduce((sum, event) => sum + (occupiedByEvent.get(String(event._id)) || 0), 0);
        const upcoming = events.filter((event) => event.status === 'scheduled' && event.date > now);
        res.json({
            metrics: {
                totalEvents: events.length,
                upcomingEvents: upcoming.filter((event) => event.availableSeats > 0).length,
                completedEvents: events.filter((event) => event.date <= now && event.status !== 'cancelled').length,
                soldOutEvents: upcoming.filter((event) => event.availableSeats <= 0).length,
                cancelledEvents: events.filter((event) => event.status === 'cancelled').length,
                registeredUsers: users,
                totalBookings: Object.values(counts).reduce((sum, value) => sum + value, 0),
                confirmedBookings: counts.confirmed || 0,
                pendingBookings: counts.pending || 0,
                cancelledBookings: counts.cancelled || 0,
                rejectedBookings: counts.rejected || 0,
                confirmedBookingValue: bookingValue[0]?.value || 0,
                totalCapacity: capacity,
                reservedSeats: occupied,
                availableCapacity: Math.max(0, capacity - occupied),
                averageOccupancyPercent: capacity ? Math.round(occupied / capacity * 100) : 0,
                highOccupancyEvents: currentEvents.filter((event) => event.totalSeats > 0 && (occupiedByEvent.get(String(event._id)) || 0) / event.totalSeats >= 0.8).length
            }
        });
    } catch {
        res.status(500).json({ message: 'Could not load the admin overview' });
    }
};

exports.adminAnalytics = async (req, res) => {
    try {
        const range = req.query.range || '30d';
        const start = getDateRange(range);
        if (start === null && range !== 'all') return res.status(400).json({ message: 'Range must be 7d, 30d, 90d, 6m, or all' });
        const bookingMatch = start ? { bookedAt: { $gte: start } } : {};
        const userMatch = start ? { createdAt: { $gte: start }, role: 'user' } : { role: 'user' };
        const bucketFormat = range === '7d' || range === '30d' ? '%Y-%m-%d' : range === '90d' ? '%G-W%V' : '%Y-%m';
        const [trends, statusCounts, categoryStats, topEvents, cityStats, userTrends] = await Promise.all([
            Booking.aggregate([{ $match: bookingMatch }, { $group: { _id: { $dateToString: { format: bucketFormat, date: '$bookedAt' } }, bookingCount: { $sum: 1 }, confirmedValue: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$amount', 0] } }, confirmedCount: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
            Booking.aggregate([{ $match: bookingMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
            Booking.aggregate([{ $match: bookingMatch }, { $lookup: { from: 'events', localField: 'eventId', foreignField: '_id', as: 'event' } }, { $unwind: '$event' }, { $group: { _id: '$event.category', bookings: { $sum: 1 }, seats: { $sum: { $ifNull: ['$quantity', 1] } }, confirmedValue: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$amount', 0] } } } }, { $sort: { bookings: -1 } }]),
            Booking.aggregate([{ $match: bookingMatch }, { $lookup: { from: 'events', localField: 'eventId', foreignField: '_id', as: 'event' } }, { $unwind: '$event' }, { $group: { _id: '$event._id', title: { $first: '$event.title' }, city: { $first: '$event.city' }, category: { $first: '$event.category' }, bookings: { $sum: 1 }, seats: { $sum: { $ifNull: ['$quantity', 1] } }, confirmedValue: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$amount', 0] } } } }, { $sort: { bookings: -1 } }, { $limit: 8 }]),
            Booking.aggregate([{ $match: bookingMatch }, { $lookup: { from: 'events', localField: 'eventId', foreignField: '_id', as: 'event' } }, { $unwind: '$event' }, { $group: { _id: '$event.city', bookings: { $sum: 1 }, seats: { $sum: { $ifNull: ['$quantity', 1] } } } }, { $sort: { bookings: -1 } }]),
            User.aggregate([{ $match: userMatch }, { $group: { _id: { $dateToString: { format: bucketFormat, date: '$createdAt' } }, registrations: { $sum: 1 } } }, { $sort: { _id: 1 } }])
        ]);
        const statuses = Object.fromEntries(statusCounts.map((entry) => [entry._id, entry.count]));
        const combinedTrends = new Map(trends.map((entry) => [entry._id, { date: entry._id, ...entry }]));
        for (const registration of userTrends) {
            const existing = combinedTrends.get(registration._id) || { date: registration._id, bookingCount: 0, confirmedValue: 0, confirmedCount: 0 };
            existing.registrations = registration.registrations;
            combinedTrends.set(registration._id, existing);
        }
        res.json({ range, bucket: bucketFormat, trends: [...combinedTrends.values()].sort((a, b) => a.date.localeCompare(b.date)), statusCounts: statuses, categoryStats, topEvents, cityStats });
    } catch {
        res.status(500).json({ message: 'Could not calculate analytics' });
    }
};

exports.adminEvents = async (req, res) => {
    try {
        const page = safePage(req.query.page);
        const limit = safeLimit(req.query.limit);
        const filter = {};
        if (req.query.category) filter.category = String(req.query.category).slice(0, 80);
        if (req.query.city) filter.city = String(req.query.city).slice(0, 80);
        if (req.query.search) {
            const value = escapeRegex(String(req.query.search).slice(0, 100));
            filter.$or = [{ title: { $regex: value, $options: 'i' } }, { city: { $regex: value, $options: 'i' } }, { venue: { $regex: value, $options: 'i' } }];
        }
        if (req.query.from || req.query.to) {
            const eventDate = {};
            if (req.query.from) { const from = new Date(req.query.from); if (Number.isNaN(from.getTime())) return res.status(400).json({ message: 'Invalid start date' }); eventDate.$gte = from; }
            if (req.query.to) { const to = new Date(req.query.to); if (Number.isNaN(to.getTime())) return res.status(400).json({ message: 'Invalid end date' }); eventDate.$lte = to; }
            if (eventDate.$gte && eventDate.$lte && eventDate.$gte > eventDate.$lte) return res.status(400).json({ message: 'Start date must be before end date' });
            filter.date = eventDate;
        }
        if (req.query.status) {
            const now = new Date();
            if (req.query.status === 'upcoming') Object.assign(filter, { status: 'scheduled', date: { $gt: now }, availableSeats: { $gt: 0 } });
            else if (req.query.status === 'sold_out') Object.assign(filter, { status: 'scheduled', date: { $gt: now }, availableSeats: 0 });
            else if (req.query.status === 'completed') Object.assign(filter, { date: { $lte: now }, status: { $ne: 'cancelled' } });
            else if (req.query.status === 'cancelled') filter.status = 'cancelled';
            else return res.status(400).json({ message: 'Invalid event status filter' });
        }
        const sort = { date: { date: 1 }, 'date-desc': { date: -1 }, title: { title: 1 }, price: { ticketPrice: 1 }, capacity: { availableSeats: 1 } }[req.query.sort || 'date'];
        if (!sort) return res.status(400).json({ message: 'Invalid event sort' });
        const [items, total] = await Promise.all([Event.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(), Event.countDocuments(filter)]);
        const ids = items.map((event) => event._id);
        const bookingTotals = ids.length ? await Booking.aggregate([
            { $match: { eventId: { $in: ids }, status: { $in: ['confirmed', 'pending'] } } },
            { $group: {
                _id: '$eventId',
                reservedSeats: { $sum: { $ifNull: ['$quantity', 1] } },
                confirmedSeats: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $ifNull: ['$quantity', 1] }, 0] } },
                confirmedBookingValue: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$amount', 0] } }
            } }
        ]) : [];
        const totalsByEvent = new Map(bookingTotals.map((entry) => [String(entry._id), entry]));
        res.json({ items: items.map((event) => {
            const totals = totalsByEvent.get(String(event._id)) || {};
            const reservedSeats = totals.reservedSeats || 0;
            return { ...event, reservedSeats, confirmedSeats: totals.confirmedSeats || 0, confirmedBookingValue: totals.confirmedBookingValue || 0, occupancyPercent: event.totalSeats ? Math.round(reservedSeats / event.totalSeats * 100) : 0, availableSeats: Math.max(0, event.totalSeats - reservedSeats), eventStatus: eventStatus({ ...event, availableSeats: Math.max(0, event.totalSeats - reservedSeats) }) };
        }), page, limit, total, pages: Math.ceil(total / limit) });
    } catch {
        res.status(500).json({ message: 'Could not load events for management' });
    }
};

function buildBookingFilter(query) {
    const filter = {};
    if (query.status) {
        if (!validStatuses.includes(query.status)) return { error: 'Invalid booking status filter' };
        filter.status = query.status;
    }
    if (query.eventId) {
        if (!mongoose.isValidObjectId(query.eventId)) return { error: 'Invalid event id' };
        filter.eventId = query.eventId;
    }
    if (query.from || query.to) {
        const bookedAt = {};
        if (query.from) { const from = new Date(query.from); if (Number.isNaN(from.getTime())) return { error: 'Invalid start date' }; bookedAt.$gte = from; }
        if (query.to) { const to = new Date(query.to); if (Number.isNaN(to.getTime())) return { error: 'Invalid end date' }; bookedAt.$lte = to; }
        if (bookedAt.$gte && bookedAt.$lte && bookedAt.$gte > bookedAt.$lte) return { error: 'Start date must be before end date' };
        filter.bookedAt = bookedAt;
    }
    return { filter };
}

exports.adminBookings = async (req, res) => {
    try {
        const page = safePage(req.query.page);
        const limit = safeLimit(req.query.limit);
        const built = buildBookingFilter(req.query);
        if (built.error) return res.status(400).json({ message: built.error });
        const filter = built.filter;
        if (req.query.search) {
            const search = String(req.query.search).slice(0, 100);
            const escaped = escapeRegex(search);
            const [events, users] = await Promise.all([
                Event.find({ $or: [{ title: { $regex: escaped, $options: 'i' } }, { city: { $regex: escaped, $options: 'i' } }] }).distinct('_id'),
                User.find({ $or: [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }] }).distinct('_id')
            ]);
            filter.$or = [{ eventId: { $in: events } }, { userId: { $in: users } }, ...(mongoose.isValidObjectId(search) ? [{ _id: search }] : [])];
        }
        const [items, total] = await Promise.all([
            Booking.find(filter).populate('eventId', 'title date city category image totalSeats availableSeats ticketPrice').populate('userId', 'name email isDemo').sort({ bookedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            Booking.countDocuments(filter)
        ]);
        res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
    } catch {
        res.status(500).json({ message: 'Could not load bookings' });
    }
};

exports.adminAttendees = async (req, res) => {
    try {
        const page = safePage(req.query.page);
        const limit = safeLimit(req.query.limit);
        const filter = { status: 'confirmed' };
        if (req.query.eventId) {
            if (!mongoose.isValidObjectId(req.query.eventId)) return res.status(400).json({ message: 'Invalid event id' });
            filter.eventId = req.query.eventId;
        }
        if (req.query.search) {
            const search = escapeRegex(String(req.query.search).slice(0, 100));
            const users = await User.find({ $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] }).distinct('_id');
            const events = await Event.find({ title: { $regex: search, $options: 'i' } }).distinct('_id');
            filter.$or = [{ userId: { $in: users } }, { eventId: { $in: events } }];
        }
        const [items, total] = await Promise.all([
            Booking.find(filter).populate('userId', 'name email isDemo').populate('eventId', 'title date city category').sort({ bookedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            Booking.countDocuments(filter)
        ]);
        res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
    } catch {
        res.status(500).json({ message: 'Could not load attendees' });
    }
};

exports.adminActivity = async (req, res) => {
    try {
        const limit = Math.min(30, safeLimit(req.query.limit));
        const [bookings, events, users] = await Promise.all([
            Booking.find().select('status userId eventId bookedAt approvedAt rejectedAt cancelledAt').populate('userId', 'name').populate('eventId', 'title').sort({ bookedAt: -1 }).limit(limit).lean(),
            Event.find().select('title createdAt createdBy').populate('createdBy', 'name').sort({ createdAt: -1 }).limit(limit).lean(),
            User.find({ role: 'user' }).select('name createdAt isDemo').sort({ createdAt: -1 }).limit(limit).lean()
        ]);
        const activity = [];
        for (const booking of bookings) {
            if (booking.bookedAt) activity.push({ id: `booking-${booking._id}`, type: 'booking_created', at: booking.bookedAt, title: `Booking request for ${booking.eventId?.title || 'an event'}`, actor: booking.userId?.name || 'Account' });
            const transition = booking.status === 'confirmed' ? ['booking_approved', booking.approvedAt] : booking.status === 'rejected' ? ['booking_rejected', booking.rejectedAt] : booking.status === 'cancelled' ? ['booking_cancelled', booking.cancelledAt] : [];
            if (transition.length && transition[1]) activity.push({ id: `${transition[0]}-${booking._id}`, type: transition[0], at: transition[1], title: `${transition[0].replace('booking_', 'Booking ')}: ${booking.eventId?.title || 'event'}`, actor: 'Organizer action' });
        }
        for (const event of events) activity.push({ id: `event-${event._id}`, type: 'event_created', at: event.createdAt, title: `Event created: ${event.title}`, actor: event.createdBy?.name || 'Organizer' });
        for (const user of users) activity.push({ id: `user-${user._id}`, type: 'user_registered', at: user.createdAt, title: 'User account registered', actor: user.name });
        res.json(activity.filter((item) => item.at).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, limit));
    } catch {
        res.status(500).json({ message: 'Could not load recent activity' });
    }
};

exports.userCalendar = async (req, res) => {
    try {
        const month = String(req.query.month || '');
        if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ message: 'Month must use YYYY-MM format' });
        const start = new Date(new Date(`${month}-01T00:00:00.000Z`).getTime() - 330 * 60 * 1000);
        if (Number.isNaN(start.getTime())) return res.status(400).json({ message: 'Invalid calendar month' });
        const end = new Date(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1)).getTime() - 330 * 60 * 1000);
        const items = await Booking.find({ userId: req.user.id, status: { $in: ['pending', 'confirmed'] } })
            .populate({ path: 'eventId', match: { date: { $gte: start, $lt: end }, status: { $ne: 'cancelled' } }, select: 'title date endDate venue city location image category status' }).lean();
        res.json(items.filter((booking) => booking.eventId));
    } catch {
        res.status(500).json({ message: 'Could not load the event calendar' });
    }
};
