const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const OTP = require('../models/OTP');
const User = require('../models/User');

dotenv.config();

const baseUrl = process.env.API_ORIGIN || 'http://127.0.0.1:5000/api';
const apiHostIsLocal = () => ['127.0.0.1', 'localhost'].includes(new URL(baseUrl).hostname);
const ephemeralEventIds = [];
const otpEmails = [];
let temporaryUserId;

async function request(route, { token, method = 'GET', body } = {}) {
    const response = await fetch(`${baseUrl}${route}`, {
        method,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, data };
}

function check(condition, message) { assert.ok(condition, message); }

async function createTempEvent(adminToken, suffix, seats, price = 300) {
    const date = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const result = await request('/events', {
        method: 'POST', token: adminToken,
        body: { title: `Runtime Integration ${suffix}`, description: 'Temporary local integration fixture.', date: date.toISOString(), endDate: new Date(date.getTime() + 60 * 60 * 1000).toISOString(), location: 'Local Test Hall, Bengaluru', venue: 'Local Test Hall', city: 'Bengaluru', organizer: 'Local Integration', category: 'Technology', totalSeats: seats, ticketPrice: price, image: '' }
    });
    assert.equal(result.status, 201, 'Admin event creation API should accept the isolated test event.');
    ephemeralEventIds.push(result.data._id);
    return result.data;
}

async function getOtp(email) {
    const otp = await OTP.findOne({ email, action: 'event_booking' }).sort({ createdAt: -1 }).lean();
    assert.ok(otp, 'OTP should be created for the booking request.');
    return otp.otp;
}

async function requestOtp(token, email) {
    otpEmails.push(email);
    await OTP.updateMany({ email, action: 'event_booking' }, { $set: { createdAt: new Date(Date.now() - 61_000) } });
    const result = await request('/bookings/send-otp', { token, method: 'POST' });
    assert.equal(result.status, 200, `OTP request API should succeed using the development-only local mail spool. ${result.data.message || ''}`);
    return getOtp(email);
}

async function cleanup() {
    if (mongoose.connection.readyState) {
        if (ephemeralEventIds.length) {
            await Ticket.deleteMany({ eventId: { $in: ephemeralEventIds } });
            await Booking.deleteMany({ eventId: { $in: ephemeralEventIds } });
            await Event.deleteMany({ _id: { $in: ephemeralEventIds } });
        }
        if (otpEmails.length) await OTP.deleteMany({ email: { $in: [...new Set(otpEmails)] } });
        if (temporaryUserId) await User.deleteOne({ _id: temporaryUserId });
        await mongoose.disconnect();
    }
}

async function run() {
    if (process.env.NODE_ENV === 'production' || process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo' || process.env.MAIL_TRANSPORT !== 'file' || !apiHostIsLocal()) {
        throw new Error('Integration tests require the guarded local demo database, loopback API, and file-backed dev email.');
    }
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    try {
        check(mongoose.connection.db.databaseName === 'eventora_demo', 'Connected database must be eventora_demo.');
        const health = await request('/health');
        assert.equal(health.status, 200);

        const [adminCount, userCount, bookingCount] = await Promise.all([
            Event.countDocuments({ demoId: { $exists: true } }),
            User.countDocuments({ demoId: { $exists: true } }),
            Booking.countDocuments({ demoId: { $exists: true } })
        ]);
        assert.deepEqual([adminCount, userCount, bookingCount], [100, 120, 500]);

        const adminLogin = await request('/auth/login', { method: 'POST', body: { email: process.env.LOCAL_TEST_ADMIN_EMAIL, password: process.env.LOCAL_TEST_ADMIN_PASSWORD } });
        const userLogin = await request('/auth/login', { method: 'POST', body: { email: process.env.LOCAL_TEST_USER_EMAIL, password: process.env.LOCAL_TEST_USER_PASSWORD } });
        assert.equal(adminLogin.status, 200, 'Configured local admin should authenticate.');
        assert.equal(userLogin.status, 200, 'Configured local user should authenticate.');
        const adminToken = adminLogin.data.token;
        const userToken = userLogin.data.token;
        check(adminToken && userToken, 'Successful local logins should return tokens.');

        const publicEvents = await request('/events');
        assert.equal(publicEvents.status, 200);
        const managed = publicEvents.data.filter((event) => event.demoId);
        assert.equal(managed.length, 100, 'Public event API should return all 100 managed events.');
        assert.equal(new Set(managed.map((event) => event.category)).size, 20);
        const galleryResults = await Promise.all(managed.map((event) => fetch(`http://127.0.0.1:5173${event.image}`)));
        assert.ok(galleryResults.every((cover) => cover.status === 200 && /image\/svg\+xml/i.test(cover.headers.get('content-type') || '')), 'All 100 managed SVG covers should load from the frontend.');
        const discoveryPage = await fetch('http://127.0.0.1:5173/events');
        assert.equal(discoveryPage.status, 200, 'Frontend event discovery route should load.');

        const userForbidden = await request('/dashboard/admin/overview', { token: userToken });
        const adminForbidden = await request('/dashboard/user/overview', { token: adminToken });
        assert.equal(userForbidden.status, 403, 'User tokens cannot access admin endpoints.');
        assert.equal(adminForbidden.status, 403, 'Admin tokens cannot use user-only endpoints.');
        const baselineDashboard = await request('/dashboard/admin/overview', { token: adminToken });
        assert.equal(baselineDashboard.status, 200);
        assert.equal(baselineDashboard.data.metrics.totalEvents, 100);
        assert.equal(baselineDashboard.data.metrics.confirmedBookings, 350);
        assert.equal(baselineDashboard.data.metrics.pendingBookings, 100);

        const otherEmail = `integration-${crypto.randomUUID()}@example.test`;
        const otherPassword = crypto.randomBytes(32).toString('base64url');
        const otherHash = await bcrypt.hash(otherPassword, 10);
        const otherUser = await User.create({ name: 'Temporary Integration Attendee', email: otherEmail, password: otherHash, role: 'user', isVerified: true });
        temporaryUserId = otherUser._id;
        const otherToken = jwt.sign({ id: String(otherUser._id), role: 'user' }, process.env.JWT_SECRET, { expiresIn: '10m' });

        const approvedEvent = await createTempEvent(adminToken, crypto.randomUUID(), 2);
        const rejectedEvent = await createTempEvent(adminToken, crypto.randomUUID(), 1);
        const raceEvent = await createTempEvent(adminToken, crypto.randomUUID(), 2);

        let otp = await requestOtp(userToken, process.env.LOCAL_TEST_USER_EMAIL);
        const otpCooldown = await request('/bookings/send-otp', { token: userToken, method: 'POST' });
        assert.equal(otpCooldown.status, 429, 'A second booking OTP request during the cooldown should be rejected.');
        let bookingResult = await request('/bookings', { token: userToken, method: 'POST', body: { eventId: approvedEvent._id, quantity: 2, otp } });
        assert.equal(bookingResult.status, 201, 'Quantity booking creation should succeed.');
        const approvedBooking = bookingResult.data.booking;
        assert.equal(approvedBooking.quantity, 2);
        assert.equal(approvedBooking.amount, 600);
        assert.equal((await Event.findById(approvedEvent._id).lean()).availableSeats, 0, 'Quantity booking should reserve two seats immediately.');

        const unauthorizedCancel = await request(`/bookings/${approvedBooking._id}`, { token: otherToken, method: 'DELETE' });
        assert.equal(unauthorizedCancel.status, 403, 'A different account cannot cancel another user booking.');
        const approveResult = await request(`/bookings/${approvedBooking._id}/confirm`, { token: adminToken, method: 'PUT', body: { paymentStatus: 'not_paid' } });
        assert.equal(approveResult.status, 200, 'Admin approval should transition a pending booking.');
        assert.equal(approveResult.data.booking.status, 'confirmed');
        check(approveResult.data.booking.approvedAt, 'Approval timestamp should be recorded.');
        const afterApprovalDashboard = await request('/dashboard/admin/overview', { token: adminToken });
        assert.equal(afterApprovalDashboard.data.metrics.confirmedBookings, 351, 'Admin overview should include the new confirmed booking.');

        const userBookings = await request('/dashboard/user/bookings', { token: userToken });
        assert.equal(userBookings.status, 200);
        check(userBookings.data.items.some((booking) => String(booking._id) === String(approvedBooking._id)), 'The owner should see their booking.');
        const attendeeList = await request(`/dashboard/admin/attendees?eventId=${approvedEvent._id}`, { token: adminToken });
        assert.equal(attendeeList.status, 200);
        assert.equal(attendeeList.data.total, 1, 'Confirmed attendees should include the approved booking.');

        otp = await requestOtp(userToken, process.env.LOCAL_TEST_USER_EMAIL);
        bookingResult = await request('/bookings', { token: userToken, method: 'POST', body: { eventId: rejectedEvent._id, quantity: 1, otp } });
        assert.equal(bookingResult.status, 201);
        const rejectedBooking = bookingResult.data.booking;
        const rejectResult = await request(`/bookings/${rejectedBooking._id}/reject`, { token: adminToken, method: 'PUT' });
        assert.equal(rejectResult.status, 200, 'Admin rejection endpoint should work.');
        assert.equal(rejectResult.data.booking.status, 'rejected');
        assert.equal((await Event.findById(rejectedEvent._id).lean()).availableSeats, 1, 'Rejection should return reserved inventory.');

        const firstOtp = await requestOtp(userToken, process.env.LOCAL_TEST_USER_EMAIL);
        const secondOtp = await requestOtp(otherToken, otherEmail);
        const concurrent = await Promise.all([
            request('/bookings', { token: userToken, method: 'POST', body: { eventId: raceEvent._id, quantity: 2, otp: firstOtp } }),
            request('/bookings', { token: otherToken, method: 'POST', body: { eventId: raceEvent._id, quantity: 2, otp: secondOtp } })
        ]);
        assert.deepEqual(concurrent.map((result) => result.status).sort(), [201, 409], 'Only one concurrent request can reserve the last two places.');
        assert.equal((await Event.findById(raceEvent._id).lean()).availableSeats, 0, 'Concurrent reservations must not overbook.');
        const winner = concurrent.find((result) => result.status === 201).data.booking;
        const raceReject = await request(`/bookings/${winner._id}/reject`, { token: adminToken, method: 'PUT' });
        assert.equal(raceReject.status, 200);
        assert.equal((await Event.findById(raceEvent._id).lean()).availableSeats, 2, 'Rejected concurrent winner should restore all reserved places.');

        const deleteWithHistory = await request(`/events/${approvedEvent._id}`, { token: adminToken, method: 'DELETE' });
        assert.equal(deleteWithHistory.status, 409, 'An event with booking history must not be deleted.');
        const cancelResult = await request(`/bookings/${approvedBooking._id}`, { token: userToken, method: 'DELETE' });
        assert.equal(cancelResult.status, 200);
        assert.equal((await Event.findById(approvedEvent._id).lean()).availableSeats, 2, 'Cancellation should restore both seats.');
        const duplicateCancel = await request(`/bookings/${approvedBooking._id}`, { token: userToken, method: 'DELETE' });
        assert.equal(duplicateCancel.status, 400, 'A duplicate cancellation should not restore seats again.');
        assert.equal((await Event.findById(approvedEvent._id).lean()).availableSeats, 2);

        const adminEvents = await request(`/dashboard/admin/events?from=${encodeURIComponent(new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString())}&to=${encodeURIComponent(new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString())}`, { token: adminToken });
        assert.equal(adminEvents.status, 200, 'Admin event date filtering should accept a valid range.');
        assert.ok(adminEvents.data.items.some((event) => String(event._id) === String(approvedEvent._id)));
        const analytics = await request('/dashboard/admin/analytics?range=all', { token: adminToken });
        assert.equal(analytics.status, 200);
        assert.ok(analytics.data.statusCounts.confirmed >= 350 && analytics.data.statusCounts.rejected >= 2, 'Analytics should reflect seeded and temporary booking lifecycle transitions.');

        console.log('HTTP integration passed: auth/roles, 100-event discovery, cover delivery, dashboard metrics, booking create/approve/reject/cancel, ownership, concurrent final-seat reservation, inventory restoration, history protection, and date-filtered analytics.');
    } finally {
        await cleanup();
    }
}

if (require.main === module) run().catch(async (error) => {
    console.error(`HTTP integration failed: ${error.message}`);
    await cleanup().catch(() => {});
    process.exitCode = 1;
});

module.exports = { run };
