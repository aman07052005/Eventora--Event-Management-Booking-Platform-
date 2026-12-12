const crypto = require('node:crypto');
const OTP = require('../models/OTP');
const { sendOTPEmail, isEmailReady } = require('./email');

const OTP_LIFETIME_MS = 5 * 60 * 1000;

async function sendOneTimeCode(email, action) {
    if (!isEmailReady()) throw new Error('Email verification is temporarily unavailable. The owner has not configured a verified email sender.');
    const cooldown = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
    const existing = await OTP.findOne({ email, action }).sort({ createdAt: -1 }).select('createdAt').lean();
    const retryAfter = existing ? Math.ceil((cooldown * 1000 - (Date.now() - new Date(existing.createdAt).getTime())) / 1000) : 0;
    if (retryAfter > 0) return { retryAfter };
    await OTP.deleteMany({ email, action });
    const code = String(crypto.randomInt(100000, 1_000_000));
    const record = await OTP.create({ email, otp: code, action, attempts: 0 });
    try {
        await sendOTPEmail(email, code, action);
        return { retryAfter: 0 };
    } catch (error) {
        await OTP.deleteOne({ _id: record._id });
        throw error;
    }
}

async function consumeOneTimeCode(email, code, action) {
    const createdAfter = new Date(Date.now() - OTP_LIFETIME_MS);
    const record = await OTP.findOne({ email, action, consumedAt: { $exists: false }, createdAt: { $gt: createdAfter }, attempts: { $lt: 5 } }).sort({ createdAt: -1 });
    if (!record) return false;
    if (record.otp !== code) {
        await OTP.updateOne({ _id: record._id, attempts: record.attempts }, { $inc: { attempts: 1 } });
        return false;
    }
    const consumed = await OTP.findOneAndUpdate({ _id: record._id, otp: code, attempts: record.attempts, consumedAt: { $exists: false }, createdAt: { $gt: createdAfter } }, { $set: { consumedAt: new Date() } });
    return Boolean(consumed);
}

module.exports = { sendOneTimeCode, consumeOneTimeCode, OTP_LIFETIME_MS };
