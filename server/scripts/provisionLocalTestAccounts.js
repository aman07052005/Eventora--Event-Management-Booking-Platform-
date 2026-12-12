const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config();

function validateConfiguration() {
    if (process.env.NODE_ENV === 'production' || process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo') {
        throw new Error('Local accounts can only be provisioned in non-production eventora_demo.');
    }
    const uri = new URL(process.env.MONGO_URI || '');
    if (!['127.0.0.1', 'localhost'].includes(uri.hostname) || uri.port !== '27018' || uri.pathname !== '/eventora_demo') {
        throw new Error('MONGO_URI must target 127.0.0.1:27018/eventora_demo.');
    }
    const accounts = [
        { name: 'Local Test Administrator', email: 'local-admin@eventora.local', role: 'admin', password: process.env.LOCAL_TEST_ADMIN_PASSWORD },
        { name: 'Local Test Attendee', email: 'local-user@eventora.local', role: 'user', password: process.env.LOCAL_TEST_USER_PASSWORD }
    ];
    if (accounts.some((account) => !account.password || account.password.length < 24)) throw new Error('Local test passwords must be configured and at least 24 characters long.');
    return accounts;
}

async function provision() {
    const accounts = validateConfiguration();
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    try {
        if (mongoose.connection.db.databaseName !== 'eventora_demo') throw new Error('Connected database identity mismatch.');
        for (const account of accounts) {
            const password = await bcrypt.hash(account.password, 12);
            const existing = await User.findOne({ email: account.email }).select('isLocalTest').lean();
            if (existing && !existing.isLocalTest) throw new Error(`Refusing to replace an unmanaged account at ${account.email}.`);
            await User.updateOne(
                { email: account.email },
                { $set: { name: account.name, role: account.role, password, isVerified: true, isDemo: false, isLocalTest: true } },
                { upsert: true, runValidators: true }
            );
        }
        console.log('Provisioned one local admin and one local attendee account. Read their passwords from server/.env.');
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) provision().catch(async (error) => {
    console.error(`Local test account provisioning failed: ${error.message}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});

module.exports = { provision, validateConfiguration };
