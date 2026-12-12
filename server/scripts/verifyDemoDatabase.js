const crypto = require('node:crypto');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Ticket = require('../models/Ticket');

dotenv.config();

const tally = (items, key) => items.reduce((result, item) => { const value = key(item); result[value] = (result[value] || 0) + 1; return result; }, {});
const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function verify() {
    if (process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo') throw new Error('Explicit demo database gate is not enabled.');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    try {
        assert(mongoose.connection.db.databaseName === 'eventora_demo', 'Connected to the wrong database.');
        const [events, users, bookings, tickets] = await Promise.all([
            Event.find({ demoId: { $exists: true } }).select('demoId title date totalSeats availableSeats ticketPrice city category status').lean(),
            User.find({ demoId: { $exists: true } }).select('demoId isDemo').lean(),
            Booking.find({ demoId: { $exists: true } }).select('demoId userId eventId quantity status amount bookedAt').lean(),
            Ticket.find({ isDemo: true }).select('bookingId seatIndex status').lean()
        ]);
        assert(events.length === 100, `Expected 100 managed events; found ${events.length}.`);
        assert(users.length === 120 && users.every((user) => user.isDemo), `Expected 120 disabled synthetic users; found ${users.length}.`);
        assert(bookings.length === 500, `Expected 500 managed bookings; found ${bookings.length}.`);
        const eligibleTickets = bookings.filter((booking) => booking.status === 'confirmed').reduce((count, booking) => count + booking.quantity, 0);
        assert(tickets.length === eligibleTickets, `Expected ${eligibleTickets} tickets for confirmed managed seats; found ${tickets.length}.`);
        assert(new Set(events.map((event) => event.demoId)).size === 100, 'Managed event IDs are not unique.');
        assert(new Set(users.map((user) => user.demoId)).size === 120, 'Managed user IDs are not unique.');
        assert(new Set(bookings.map((booking) => booking.demoId)).size === 500, 'Managed booking IDs are not unique.');
        const categories = tally(events, (event) => event.category);
        const cities = tally(events, (event) => event.city);
        assert(Object.keys(categories).length === 20 && Object.values(categories).every((count) => count === 5), 'Category distribution does not contain five events in each of 20 categories.');
        assert(Object.keys(cities).length === 20 && Object.values(cities).every((count) => count === 5), 'City distribution does not contain five events in each of 20 cities.');

        const now = new Date();
        const eventStates = tally(events, (event) => event.status === 'cancelled' ? 'cancelled' : event.date <= now ? 'completed' : event.availableSeats <= 0 ? 'sold_out' : 'upcoming');
        assert(eventStates.upcoming === 75 && eventStates.sold_out === 10 && eventStates.completed === 15, `Unexpected event states: ${JSON.stringify(eventStates)}`);
        const bookingStates = tally(bookings, (booking) => booking.status);
        assert(bookingStates.confirmed === 350 && bookingStates.pending === 100 && bookingStates.cancelled === 50, `Unexpected booking states: ${JSON.stringify(bookingStates)}`);

        const usersById = new Set(users.map((user) => String(user._id)));
        const eventsById = new Map(events.map((event) => [String(event._id), event]));
        const reserved = new Map();
        for (const booking of bookings) {
            const event = eventsById.get(String(booking.eventId));
            assert(event && usersById.has(String(booking.userId)), `Booking ${booking.demoId} has a broken reference.`);
            assert(Number.isInteger(booking.quantity) && booking.quantity >= 1 && booking.quantity <= 10, `Booking ${booking.demoId} has invalid quantity.`);
            assert(booking.amount === event.ticketPrice * booking.quantity, `Booking ${booking.demoId} has an inconsistent amount.`);
            assert(booking.bookedAt < event.date, `Booking ${booking.demoId} is dated after its event.`);
            if (['confirmed', 'pending'].includes(booking.status)) reserved.set(String(booking.eventId), (reserved.get(String(booking.eventId)) || 0) + booking.quantity);
        }
        for (const event of events) {
            const seats = reserved.get(String(event._id)) || 0;
            assert(seats <= event.totalSeats, `Event ${event.demoId} is overbooked.`);
            assert(event.availableSeats === event.totalSeats - seats, `Event ${event.demoId} inventory does not reconcile.`);
        }

        const signatureRecords = [
            ...events.map((event) => `E|${event.demoId}|${event.date.toISOString()}|${event.status}|${event.totalSeats}|${event.availableSeats}`),
            ...users.map((user) => `U|${user.demoId}|${user.isDemo}`),
            ...bookings.map((booking) => `B|${booking.demoId}|${booking.bookedAt.toISOString()}|${booking.status}|${booking.quantity}|${booking.amount}`)
        ].sort().join('\n');
        const signature = crypto.createHash('sha256').update(signatureRecords).digest('hex');
        const result = { database: mongoose.connection.db.databaseName, events: events.length, categories: Object.keys(categories).length, users: users.length, bookings: bookings.length, tickets: tickets.length, eventStates, bookingStates, inventory: 'consistent', references: 'valid', signature };
        console.log(JSON.stringify(result));
        return result;
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) verify().catch(async (error) => {
    console.error(`Demo database verification failed: ${error.message}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});

module.exports = { verify };
