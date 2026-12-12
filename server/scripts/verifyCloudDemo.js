const path = require('node:path');
const dotenv = require('dotenv');
const cloudEnv = dotenv.config({ path: path.join(__dirname, '..', '.env.cloud-seed') });
const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');

async function verify() {
    if (cloudEnv.error && !process.env.MONGO_URI) throw new Error('Create server/.env.cloud-seed from .env.cloud-seed.example.');
    const uri = new URL(process.env.MONGO_URI || '');
    const databaseName = decodeURIComponent(uri.pathname.replace(/^\//, '').split('/')[0] || '');
    if (uri.protocol !== 'mongodb+srv:' || !uri.hostname.toLowerCase().endsWith('.mongodb.net') || databaseName !== 'eventora_demo' || !uri.username || !uri.password) throw new Error('Verification requires the dedicated credentialed Atlas eventora_demo URI.');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10_000, maxPoolSize: 2 });
    try {
        if (mongoose.connection.db.databaseName !== 'eventora_demo') throw new Error('Connected database identity mismatch.');
        const [events, users, bookings, tickets, privateUsers, privateEvents, privateBookings] = await Promise.all([
            Event.countDocuments({ demoId: { $exists: true } }), User.countDocuments({ demoId: { $exists: true }, isDemo: true }),
            Booking.countDocuments({ demoId: { $exists: true } }), Ticket.countDocuments({ isDemo: true }),
            User.countDocuments({ demoId: { $exists: false } }), Event.countDocuments({ demoId: { $exists: false } }), Booking.countDocuments({ demoId: { $exists: false } })
        ]);
        const eligibleTickets = await Booking.aggregate([{ $match: { demoId: { $exists: true }, status: 'confirmed' } }, { $group: { _id: null, count: { $sum: '$quantity' } } }]);
        const expectedTickets = eligibleTickets[0]?.count || 0;
        const result = { database: mongoose.connection.db.databaseName, events, syntheticUsers: users, bookings, tickets, nonDemoUsers: privateUsers, nonDemoEvents: privateEvents, nonDemoBookings: privateBookings };
        if (events !== 100 || users !== 120 || bookings !== 500 || tickets !== expectedTickets || privateUsers || privateEvents || privateBookings) throw new Error(`Cloud demo dataset verification did not pass: ${JSON.stringify(result)}; expected ${expectedTickets} eligible tickets.`);
        console.log(JSON.stringify({ ...result, expectedTickets, baseline: 'passed' }));
    } finally { await mongoose.disconnect(); }
}

verify().catch(async (error) => {
    console.error(`Cloud demo verification failed safely: ${error.message}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});
