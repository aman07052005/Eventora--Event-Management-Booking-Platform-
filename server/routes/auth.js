const express = require('express');
const router = express.Router();
const { register, login, verifyOTP } = require('../controllers/authController');
const { registrationLimit, loginLimit, otpLimit } = require('../middleware/rateLimits');

router.post('/register', registrationLimit, register);
router.post('/login', loginLimit, login);
router.post('/verify-otp', otpLimit, verifyOTP);

module.exports = router;
