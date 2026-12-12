const dotenv = require('dotenv');
dotenv.config();
const mongoose = require('mongoose');
const Event = require('../models/Event');
const { allDemoEvents } = require('../demoData');

function indiaDay(date) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function startTime(category, slot) {
    const name = category.toLowerCase();
    if (name.includes('music') || name.includes('comedy') || name.includes('performing') || name === 'art') return [19, slot % 2 ? 0 : 30];
    if (name === 'sports' || name === 'wellness') return [7, slot % 2 ? 30 : 0];
    if (name.includes('food')) return [17, slot % 2 ? 30 : 0];
    if (name.includes('community') || name === 'family & recreation') return [10 + (slot % 2), 0];
    return [9 + (slot % 4) * 2, slot % 2 ? 30 : 0];
}

async function reconcile() {
    if (process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo' || !process.env.MONGO_URI) throw new Error('Dedicated demo database gates are required.');
    const uri = new URL(process.env.MONGO_URI);
    if (uri.pathname.replace(/^\//, '').split('/')[0] !== 'eventora_demo') throw new Error('MongoDB URI must name eventora_demo.');
    await mongoose.connect(process.env.MONGO_URI);
    try {
        if (mongoose.connection.name !== 'eventora_demo') throw new Error('Connected database is not eventora_demo.');
        const ids = allDemoEvents.map((event) => event.demoId);
        const records = await Event.find({ demoId: { $in: ids } }).select('demoId category date').lean();
        if (records.length !== 100) throw new Error('Expected exactly 100 managed demo events; no changes were made.');
        const configById = new Map(allDemoEvents.map((event) => [event.demoId, event]));
        const operations = records.map((record) => {
            const config = configById.get(record.demoId);
            const { year, month, day } = indiaDay(record.date);
            const [hour, minute] = startTime(record.category, Number(record.demoId.slice(-2)) - 1);
            const corrected = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), hour - 5, minute - 30));
            return { updateOne: { filter: { _id: record._id, demoId: record.demoId }, update: { $set: { date: corrected, endDate: new Date(corrected.getTime() + 3 * 60 * 60 * 1000) } } } };
        });
        const result = await Event.bulkWrite(operations, { ordered: true });
        console.log(`Reconciled India Standard Time starts for ${result.modifiedCount} managed events. Event local dates and all booking records were preserved.`);
    } finally { await mongoose.disconnect(); }
}

if (require.main === module) reconcile().catch(async () => { console.error('Event time reconciliation failed safely; review the dedicated database configuration and managed event count.'); if (mongoose.connection.readyState) await mongoose.disconnect(); process.exitCode = 1; });
module.exports = { reconcile, startTime, indiaDay };
