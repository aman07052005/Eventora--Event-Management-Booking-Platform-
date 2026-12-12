const dotenv = require('dotenv');
dotenv.config();
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');

async function migrate() {
    if (process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo' || !process.env.MONGO_URI) throw new Error('Dedicated demo database gates are required.');
    const uri = new URL(process.env.MONGO_URI);
    if (uri.pathname.replace(/^\//, '').split('/')[0] !== 'eventora_demo') throw new Error('MongoDB URI must name eventora_demo.');
    await mongoose.connect(process.env.MONGO_URI);
    try {
        if (mongoose.connection.name !== 'eventora_demo') throw new Error('Connected database is not eventora_demo.');
        const bookings = await Booking.find({ demoId: { $exists: true }, status: 'confirmed' }).select('_id eventId userId quantity demoId').lean();
        const ops = [];
        for (const booking of bookings) for (let seatIndex = 1; seatIndex <= booking.quantity; seatIndex += 1) {
            const ticketRef = `EV-${booking._id.toString().slice(-8).toUpperCase()}-${String(seatIndex).padStart(2, '0')}`;
            ops.push({ updateOne: { filter: { bookingId: booking._id, seatIndex }, update: { $setOnInsert: { ticketRef, bookingId: booking._id, eventId: booking.eventId, userId: booking.userId, seatIndex, isDemo: true, status: 'issued' } }, upsert: true } });
        }
        if (ops.length) await Ticket.bulkWrite(ops, { ordered: true });
        const count = await Ticket.countDocuments({ isDemo: true });
        console.log(`Idempotent demo ticket migration complete: ${count} fictional seat tickets for ${bookings.length} confirmed demonstration bookings.`);
    } finally { await mongoose.disconnect(); }
}

if (require.main === module) migrate().catch(async () => { console.error('Demo ticket migration failed safely; check dedicated database gates and ticket uniqueness.'); if (mongoose.connection.readyState) await mongoose.disconnect(); process.exitCode = 1; });
module.exports = { migrate };
