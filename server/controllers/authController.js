const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { isEmailReady } = require('../utils/email');
const { sendOneTimeCode, consumeOneTimeCode } = require('../utils/otpService');

const generateToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '12h' });
const emailUnavailable = (res) => res.status(503).json({ message: 'Email verification is unavailable because the owner has not configured a verified email sender. Try the guest or isolated demo experience.' });
const cooldownResponse = (res, retryAfter) => { res.setHeader('Retry-After', String(retryAfter)); return res.status(429).json({ message: `Please wait ${retryAfter} seconds before requesting another code.`, retryAfter }); };

exports.register = async (req, res) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
        if (password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Password must be between 8 and 128 characters' });
        if (!isEmailReady()) return emailUnavailable(res);
        if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists' });
        const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'user', isVerified: false });
        try {
            const result = await sendOneTimeCode(email, 'account_verification');
            if (result.retryAfter) { await User.deleteOne({ _id: user._id, isVerified: false }); return cooldownResponse(res, result.retryAfter); }
        } catch {
            await User.deleteOne({ _id: user._id, isVerified: false });
            return res.status(503).json({ message: 'Could not send the verification email. Try again later.' });
        }
        return res.status(201).json({ message: 'Verification code sent. Check your inbox.', email: user.email });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
        return res.status(500).json({ message: 'Could not complete registration' });
    }
};

exports.login = async (req, res) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
        const user = await User.findOne({ email });
        if (!user || user.isDemo || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid credentials' });
        if (!user.isVerified && user.role !== 'admin') {
            if (!isEmailReady()) return emailUnavailable(res);
            const result = await sendOneTimeCode(user.email, 'account_verification');
            if (result.retryAfter) return cooldownResponse(res, result.retryAfter);
            return res.status(403).json({ message: 'Account not verified. Check your email for a verification code.', needsVerification: true, email: user.email });
        }
        return res.json({ _id: user.id, name: user.name, email: user.email, role: user.role, token: generateToken(user.id, user.role) });
    } catch {
        return res.status(503).json({ message: 'Sign-in is temporarily unavailable' });
    }
};

exports.verifyOTP = async (req, res) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Enter a valid email and 6-digit code' });
        if (!await consumeOneTimeCode(email, otp, 'account_verification')) return res.status(400).json({ message: 'Invalid, expired, or locked verification code' });
        const user = await User.findOneAndUpdate({ email, role: 'user', isDemo: { $ne: true } }, { isVerified: true }, { returnDocument: 'after' });
        if (!user) return res.status(404).json({ message: 'Account not found' });
        return res.json({ _id: user.id, name: user.name, email: user.email, role: user.role, token: generateToken(user.id, user.role) });
    } catch {
        return res.status(500).json({ message: 'Could not verify the account' });
    }
};
