const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../config');
const { isEmailReady } = require('../utils/email');

const valid = { NODE_ENV: 'production', PORT: '10000', MONGO_URI: 'mongodb+srv://eventora:secret@cluster.example/eventora_demo?retryWrites=true', JWT_SECRET: 'x'.repeat(48), APP_ORIGIN: 'https://eventora.example' };

test('production configuration requires a database, strong JWT secret, and HTTPS origin', () => {
    assert.throws(() => loadConfig({ ...valid, MONGO_URI: '' }), /MONGO_URI is required/);
    assert.throws(() => loadConfig({ ...valid, JWT_SECRET: 'short' }), /at least 32 characters/);
    assert.throws(() => loadConfig({ ...valid, APP_ORIGIN: 'http://eventora.example' }), /HTTPS origin/);
    assert.throws(() => loadConfig({ ...valid, PORT: '70000' }), /PORT must be an integer/);
    assert.throws(() => loadConfig({ ...valid, JWT_EXPIRES_IN: '8d' }), /JWT_EXPIRES_IN/);
});

test('production settings parse the runtime port and demo limits without changing secrets', () => {
    const config = loadConfig({ ...valid, DEMO_SESSION_TTL_MINUTES: '45', DEMO_SESSION_RATE_LIMIT: '5', OTP_RESEND_COOLDOWN_SECONDS: '90' });
    assert.equal(config.port, 10000);
    assert.equal(config.demoSessionTtlMinutes, 45);
    assert.equal(config.demoSessionRateLimit, 5);
    assert.equal(config.otpResendCooldownSeconds, 90);
    assert.equal(config.mongoUri, valid.MONGO_URI);
});

test('production email stays disabled without owner-verified Brevo configuration', () => {
    assert.equal(isEmailReady({ NODE_ENV: 'production', EMAIL_PROVIDER: 'disabled' }), false);
    assert.equal(isEmailReady({ NODE_ENV: 'production', EMAIL_PROVIDER: 'brevo', BREVO_API_KEY: 'x', EMAIL_FROM: 'events@example.test', EMAIL_FROM_VERIFIED: 'false' }), false);
    assert.equal(isEmailReady({ NODE_ENV: 'production', EMAIL_PROVIDER: 'brevo', BREVO_API_KEY: 'x', EMAIL_FROM: 'events@example.test', EMAIL_FROM_VERIFIED: 'true' }), true);
    assert.equal(isEmailReady({ NODE_ENV: 'production', MAIL_TRANSPORT: 'file', EMAIL_USER: 'x', EMAIL_PASS: 'y' }), false);
});
