const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const { loadConfig } = require('./config');
const { createApp } = require('./app');

let config;
try {
    config = loadConfig();
} catch (error) {
    console.error(`Invalid application configuration: ${error.message}`);
    process.exit(1);
}

if (config.production) mongoose.set('autoIndex', false);
const app = createApp(config);
let httpServer;
let shuttingDown = false;

async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down gracefully.`);
    const forceExit = setTimeout(() => process.exit(1), 10_000);
    forceExit.unref();
    if (httpServer) await new Promise((resolve) => httpServer.close(resolve));
    try { await mongoose.disconnect(); }
    catch { console.error('Database shutdown failed.'); process.exitCode = 1; }
    clearTimeout(forceExit);
    process.exit();
}

for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { void shutdown(signal); });

async function start() {
    await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 10_000,
        maxPoolSize: 10,
        minPoolSize: 0,
        maxIdleTimeMS: 30_000,
        socketTimeoutMS: 45_000
    });
    httpServer = app.listen(config.port, '0.0.0.0', () => {
        console.log(`Eventora ${config.nodeEnv} server listening on port ${config.port}; database ready.`);
    });
}

start().catch(async (error) => {
    console.error(`Application startup failed: ${error.name || 'Error'} (${error.code || 'database connection/configuration'}).`);
    await mongoose.disconnect().catch(() => {});
    process.exitCode = 1;
});
