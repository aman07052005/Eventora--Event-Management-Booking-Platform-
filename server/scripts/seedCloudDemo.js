const dotenv = require('dotenv');
const path = require('node:path');
const cloudEnvPath = path.join(__dirname, '..', '.env.cloud-seed');
const cloudEnv = dotenv.config({ path: cloudEnvPath });
const mongoose = require('mongoose');
const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const { seedDatabase } = require('../seed');

async function main() {
    if (cloudEnv.error && !process.env.MONGO_URI) throw new Error('Create server/.env.cloud-seed from .env.cloud-seed.example and set the dedicated Atlas URI.');
    if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI to the dedicated Atlas eventora_demo database before running this command.');
    const uri = new URL(process.env.MONGO_URI);
    const databaseName = decodeURIComponent(uri.pathname.replace(/^\//, '').split('/')[0] || '');
    if (uri.protocol !== 'mongodb+srv:' || !uri.hostname.toLowerCase().endsWith('.mongodb.net') || !uri.username || !uri.password) throw new Error('A credentialed MongoDB Atlas mongodb+srv:// URI is required.');
    if (databaseName !== 'eventora_demo') throw new Error('Cloud seeding requires a remote URI whose database is eventora_demo.');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10_000, maxPoolSize: 2 });
    if (mongoose.connection.db.databaseName !== 'eventora_demo') { await mongoose.disconnect(); throw new Error('Connected database identity did not match eventora_demo. No data was changed.'); }
    await mongoose.disconnect();
    const prompt = readline.createInterface({ input: stdin, output: stdout });
    try {
        const identity = await prompt.question('Type eventora_demo to confirm the connected remote database identity: ');
        if (identity !== 'eventora_demo') throw new Error('Cloud seed cancelled; database identity was not confirmed.');
        const approval = await prompt.question('Seed the fictional Eventora baseline (100 events, 120 synthetic users, 500 bookings, eligible tickets)? Type SEED EVENTORA DEMO: ');
        if (approval !== 'SEED EVENTORA DEMO') throw new Error('Cloud seed cancelled; explicit confirmation was not provided.');
    } finally { prompt.close(); }
    process.env.DEMO_DATABASE = 'true';
    process.env.DEMO_DATABASE_NAME = 'eventora_demo';
    await seedDatabase();
}

main().catch(async (error) => {
    console.error(`Cloud demonstration seed stopped safely: ${error.message}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});
