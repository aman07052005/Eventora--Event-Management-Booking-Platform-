const express = require('express');
const { protect, admin } = require('../middleware/auth');
const dashboard = require('../controllers/dashboardController');
const experience = require('../controllers/experienceController');

const router = express.Router();
const userOnly = (req, res, next) => req.user?.role === 'user' ? next() : res.status(403).json({ message: 'User dashboard access required' });
const userRoute = (handler) => [protect, userOnly, handler];
const adminRoute = (handler) => [protect, admin, handler];

router.get('/user/overview', ...userRoute(dashboard.userOverview));
router.get('/user/bookings', ...userRoute(dashboard.userBookings));
router.get('/user/recommendations', ...userRoute(dashboard.userRecommendations));
router.get('/user/calendar', ...userRoute(dashboard.userCalendar));
router.get('/user/tickets', ...userRoute(experience.myTickets));
router.post('/user/tickets/:id/present', ...userRoute(experience.presentTicket));
router.get('/user/tickets/:id.pdf', ...userRoute(experience.downloadTicketPdf));
router.get('/user/wishlist', ...userRoute(experience.wishlist));
router.post('/user/wishlist/:eventId', ...userRoute(experience.addWishlist));
router.delete('/user/wishlist/:eventId', ...userRoute(experience.removeWishlist));
router.get('/user/waitlist', ...userRoute(experience.myWaitlist));
router.post('/user/waitlist/:eventId', ...userRoute(experience.joinWaitlist));
router.delete('/user/waitlist/:eventId', ...userRoute(experience.leaveWaitlist));
router.get('/admin/overview', ...adminRoute(dashboard.adminOverview));
router.get('/admin/analytics', ...adminRoute(dashboard.adminAnalytics));
router.get('/admin/events', ...adminRoute(dashboard.adminEvents));
router.get('/admin/bookings', ...adminRoute(dashboard.adminBookings));
router.get('/admin/attendees', ...adminRoute(dashboard.adminAttendees));
router.get('/admin/activity', ...adminRoute(dashboard.adminActivity));
router.get('/admin/waitlists', ...adminRoute(experience.adminWaitlists));
router.get('/admin/tickets/stats', ...adminRoute(experience.adminTicketStats));
router.get('/admin/attendees/export', ...adminRoute(experience.exportAttendees));
router.post('/admin/tickets/verify', ...adminRoute(experience.verifyTicket));
router.post('/admin/tickets/check-in', ...adminRoute(experience.checkInTicket));

module.exports = router;
