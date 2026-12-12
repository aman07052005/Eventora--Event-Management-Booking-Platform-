const path = require('node:path');

function loadConfig(env = process.env) {
    const nodeEnv = env.NODE_ENV || 'development';
    const production = nodeEnv === 'production';
    const port = env.PORT == null || env.PORT === '' ? 5000 : Number(env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
    if (!env.MONGO_URI) throw new Error('MONGO_URI is required.');
    let mongo;
    try { mongo = new URL(env.MONGO_URI); } catch { throw new Error('MONGO_URI must be a valid MongoDB connection string.'); }
    if (!['mongodb:', 'mongodb+srv:'].includes(mongo.protocol)) throw new Error('MONGO_URI must use mongodb:// or mongodb+srv://.');
    if (!env.JWT_SECRET) throw new Error('JWT_SECRET is required.');
    if (production && env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters in production.');
    const jwtExpiresIn = env.JWT_EXPIRES_IN || '12h';
    const expiryMatch = /^(\d+)(m|h|d)$/.exec(jwtExpiresIn);
    const expiryMs = expiryMatch ? Number(expiryMatch[1]) * ({ m: 60_000, h: 3_600_000, d: 86_400_000 })[expiryMatch[2]] : 0;
    if (expiryMs < 15 * 60_000 || expiryMs > 7 * 86_400_000) throw new Error('JWT_EXPIRES_IN must be between 15 minutes and 7 days.');
    let appOrigin = '';
    if (production) {
        if (!env.APP_ORIGIN) throw new Error('APP_ORIGIN is required in production.');
        try {
            const parsed = new URL(env.APP_ORIGIN);
            if (parsed.origin !== env.APP_ORIGIN.replace(/\/$/, '') || (parsed.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(parsed.hostname))) throw new Error();
            appOrigin = parsed.origin;
        } catch { throw new Error('APP_ORIGIN must be a valid HTTPS origin (HTTP is allowed only for localhost).'); }
    }
    const ttl = Number(env.DEMO_SESSION_TTL_MINUTES || 90);
    const demoRate = Number(env.DEMO_SESSION_RATE_LIMIT || 8);
    const otpCooldown = Number(env.OTP_RESEND_COOLDOWN_SECONDS || 60);
    if (!Number.isInteger(ttl) || ttl < 5 || ttl > 1440) throw new Error('DEMO_SESSION_TTL_MINUTES must be an integer from 5 to 1440.');
    if (!Number.isInteger(demoRate) || demoRate < 1 || demoRate > 60) throw new Error('DEMO_SESSION_RATE_LIMIT must be an integer from 1 to 60.');
    if (!Number.isInteger(otpCooldown) || otpCooldown < 30 || otpCooldown > 600) throw new Error('OTP_RESEND_COOLDOWN_SECONDS must be an integer from 30 to 600.');
    return {
        nodeEnv, production, port, mongoUri: env.MONGO_URI, appOrigin,
        jwtExpiresIn,
        clientDist: path.join(__dirname, '..', 'client', 'dist'),
        demoEnabled: env.DEMO_ENABLED !== 'false', demoSessionTtlMinutes: ttl, demoSessionRateLimit: demoRate,
        otpResendCooldownSeconds: otpCooldown,
        emailProvider: env.EMAIL_PROVIDER || (nodeEnv === 'development' && env.MAIL_TRANSPORT === 'file' ? 'file' : 'disabled'),
        emailFromVerified: env.EMAIL_FROM_VERIFIED === 'true'
    };
}

module.exports = { loadConfig };
