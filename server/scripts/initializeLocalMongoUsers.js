const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

function assertLocalDemoConfiguration() {
    if (process.env.NODE_ENV === 'production' || process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo') {
        throw new Error('This helper only runs for a non-production eventora_demo database.');
    }
    const appUri = new URL(process.env.MONGO_URI || '');
    if (!['127.0.0.1', 'localhost'].includes(appUri.hostname) || appUri.port !== '27018' || appUri.pathname !== '/eventora_demo') {
        throw new Error('MONGO_URI must target 127.0.0.1:27018/eventora_demo.');
    }
    for (const key of ['MONGO_ROOT_USERNAME', 'MONGO_APP_USERNAME']) if (!process.env[key]) throw new Error(`Missing ${key}.`);
    for (const key of ['MONGO_ROOT_PASSWORD', 'MONGO_APP_PASSWORD']) if (!process.env[key] || process.env[key].length < 20) throw new Error(`Missing or too-short ${key}.`);
}

async function initialize() {
    assertLocalDemoConfiguration();
    const rootUser = encodeURIComponent(process.env.MONGO_ROOT_USERNAME);
    const rootPassword = encodeURIComponent(process.env.MONGO_ROOT_PASSWORD);
    const rootUri = `mongodb://${rootUser}:${rootPassword}@127.0.0.1:27018/admin?authSource=admin`;
    const noAuthUri = 'mongodb://127.0.0.1:27018/admin';

    try {
        await mongoose.connect(noAuthUri, { serverSelectionTimeoutMS: 5000 });
        try {
            await mongoose.connection.db.admin().command({ createUser: process.env.MONGO_ROOT_USERNAME, pwd: process.env.MONGO_ROOT_PASSWORD, roles: [{ role: 'root', db: 'admin' }] });
        } catch (error) {
            if (![13, 51003, 51002].includes(error.code)) throw error;
        }
    } finally {
        if (mongoose.connection.readyState) await mongoose.disconnect();
    }

    await mongoose.connect(rootUri, { serverSelectionTimeoutMS: 5000 });
    try {
        if (mongoose.connection.db.databaseName !== 'admin') throw new Error('Root authentication database identity mismatch.');
        const appDb = mongoose.connection.useDb('eventora_demo').db;
        const appUser = process.env.MONGO_APP_USERNAME;
        const result = await appDb.command({ usersInfo: { user: appUser, db: 'eventora_demo' } });
        const userExists = result.users.some((user) => user.user === appUser);
        const command = {
            [userExists ? 'updateUser' : 'createUser']: appUser,
            pwd: process.env.MONGO_APP_PASSWORD,
            roles: [{ role: 'readWrite', db: 'eventora_demo' }]
        };
        await appDb.command(command);
        console.log('Local MongoDB authentication initialized for eventora_demo.');
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) initialize().catch(async (error) => {
    let safeMessage = error.message || 'Unspecified error';
    for (const secret of [process.env.MONGO_ROOT_PASSWORD, process.env.MONGO_APP_PASSWORD]) if (secret) safeMessage = safeMessage.replaceAll(secret, '[redacted]');
    console.error(`Local MongoDB user initialization failed (${error.name || 'Error'}, code ${error.code || 'not supplied'}): ${safeMessage}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});

module.exports = { initialize, assertLocalDemoConfiguration };
