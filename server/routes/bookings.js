const express = require('express');
const router = express.Router();
const { bookEvent, confirmBooking, rejectBooking, getMyBookings, cancelBooking, sendBookingOTP } = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/auth');
const { bookingOtpLimit } = require('../middleware/rateLimits');

router.post('/send-otp', bookingOtpLimit, protect, sendBookingOTP);
router.post('/', protect, bookEvent);
router.put('/:id/confirm', protect, admin, confirmBooking);
router.put('/:id/reject', protect, admin, rejectBooking);
router.get('/my', protect, getMyBookings);
router.delete('/:id', protect, cancelBooking);

module.exports = router;
