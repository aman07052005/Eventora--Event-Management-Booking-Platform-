const { rateLimit } = require('express-rate-limit');

const limiter = (limit, windowMs, message) => rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message },
    skipSuccessfulRequests: false
});

module.exports = {
    registrationLimit: limiter(5, 60 * 60 * 1000, 'Too many registration attempts. Try again later.'),
    loginLimit: limiter(20, 15 * 60 * 1000, 'Too many sign-in attempts. Try again later.'),
    otpLimit: limiter(8, 15 * 60 * 1000, 'Too many verification attempts. Try again later.'),
    bookingOtpLimit: limiter(20, 15 * 60 * 1000, 'Too many booking verification requests. Try again later.')
};
