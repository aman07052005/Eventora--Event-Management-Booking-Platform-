const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('node:path');

const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const bookingRoutes = require('./routes/bookings');
const dashboardRoutes = require('./routes/dashboard');
const demoRoutes = require('./routes/demo');

function createApp(config) {
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', config.production ? 1 : false);
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"], baseUri: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"],
                formAction: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", 'https://images.unsplash.com', 'data:', 'blob:'], fontSrc: ["'self'", 'data:'], connectSrc: ["'self'"],
                upgradeInsecureRequests: config.production ? [] : null
            }
        },
        crossOriginEmbedderPolicy: false
    }));
    const allowedOrigins = config.production
        ? new Set([config.appOrigin])
        : new Set([...(process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map((value) => value.trim()), config.appOrigin].filter(Boolean));
    app.use(cors({ origin(origin, callback) { callback(null, !origin || allowedOrigins.has(origin)); }, credentials: false, methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], maxAge: 600 }));
    app.use(express.json({ limit: '64kb', strict: true }));
    app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests. Please try again shortly.' } }));

    app.get('/api/health', (req, res) => {
        const ready = require('mongoose').connection.readyState === 1;
        res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
    });
    app.use('/api/auth', authRoutes);
    app.use('/api/events', eventRoutes);
    app.use('/api/bookings', bookingRoutes);
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/demo', (req, res, next) => config.demoEnabled ? next() : res.status(503).json({ message: 'Interactive demos are temporarily unavailable.' }));
    app.use('/api/demo', demoRoutes);

    app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
    const clientDist = config.clientDist || path.join(__dirname, '..', 'client', 'dist');
    app.use(express.static(clientDist, {
        index: false,
        maxAge: config.production ? '1d' : 0,
        etag: true,
        setHeaders(res, filePath) {
            if (filePath.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            else if (filePath.includes(`${path.sep}images${path.sep}events${path.sep}`) || filePath.includes(`${path.sep}images${path.sep}cities${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        }
    }));
    app.get('*', (req, res, next) => {
        if (req.path === '/api' || req.path.startsWith('/api/')) return next();
        res.sendFile(path.join(clientDist, 'index.html'), (error) => error && next(error));
    });
    app.use((req, res) => res.status(404).json({ message: 'Resource not found' }));
    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        const status = error.status === 413 ? 413 : error.type === 'entity.parse.failed' ? 400 : 500;
        if (!config.production) console.error(`Request failed (${status}, ${error.code || error.type || 'request'}).`);
        res.status(status).json({ message: status === 413 ? 'Request body is too large' : status === 400 ? 'Invalid JSON request body' : 'Server error' });
    });
    return app;
}

module.exports = { createApp };
