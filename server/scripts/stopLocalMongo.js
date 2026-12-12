const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

async function stop() {
    if (process.env.NODE_ENV === 'production') throw new Error('Refusing to stop MongoDB from a production environment.');
    const uri = new URL(process.env.MONGO_URI || '');
    if (!['127.0.0.1', 'localhost'].includes(uri.hostname) || uri.port !== '27018' || uri.pathname !== '/eventora_demo') throw new Error('MONGO_URI does not identify the isolated local demo database.');
    if (!process.env.MONGO_ROOT_USERNAME || !process.env.MONGO_ROOT_PASSWORD) throw new Error('Local MongoDB administrator credentials are not configured.');
    const rootUri = `mongodb://${encodeURIComponent(process.env.MONGO_ROOT_USERNAME)}:${encodeURIComponent(process.env.MONGO_ROOT_PASSWORD)}@127.0.0.1:27018/admin?authSource=admin`;
    await mongoose.connect(rootUri, { serverSelectionTimeoutMS: 5000 });
    try {
        await mongoose.connection.db.admin().command({ shutdown: 1 });
    } catch (error) {
        if (!['ECONNRESET', 'ECONNREFUSED'].includes(error.code) && error.name !== 'MongoNetworkError') throw error;
    } finally {
        if (mongoose.connection.readyState) await mongoose.disconnect();
    }
    console.log('Requested shutdown of the isolated MongoDB instance on 127.0.0.1:27018.');
}

if (require.main === module) stop().catch(async () => {
    console.error('Local MongoDB shutdown failed. No unrelated process was terminated.');
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});

module.exports = { stop };
