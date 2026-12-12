const dotenv = require('dotenv');
dotenv.config();
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Wishlist = require('../models/Wishlist');
const Waitlist = require('../models/Waitlist');
const OTP = require('../models/OTP');
const { consumeOneTimeCode } = require('../utils/otpService');
const base = `http://127.0.0.1:${process.env.PORT || 5000}/api`;

async function call(path, { token, method = 'GET', body, type = 'json' } = {}) {
    const response = await fetch(`${base}${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const contentType = response.headers.get('content-type') || '';
    const data = type === 'buffer' ? Buffer.from(await response.arrayBuffer()) : contentType.includes('json') ? await response.json() : await response.text();
    return { status: response.status, contentType, data };
}

async function run() {
    if (process.env.DEMO_DATABASE !== 'true' || process.env.DEMO_DATABASE_NAME !== 'eventora_demo' || !process.env.MONGO_URI || new URL(process.env.MONGO_URI).pathname.split('/')[1] !== 'eventora_demo') throw new Error('Dedicated demo database gates are required.');
    await mongoose.connect(process.env.MONGO_URI);
    let user; let admin; let testUser; let event; let waitEvent; let booking; let waitlist;
    const createdTicketIds = [];
    const results = {};
    try {
        if (mongoose.connection.name !== 'eventora_demo') throw new Error('Connected database is not eventora_demo.');
        user = await User.findOne({ isDemo: true, role: 'user' }).select('_id name email role isDemo');
        admin = await User.findOne({ isLocalTest: true, role: 'admin' }).select('_id role');
        if (!user || !admin) throw new Error('Expected local synthetic test attendee and local test admin.');
        const userToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '10m' });
        const adminToken = jwt.sign({ id: admin.id }, process.env.JWT_SECRET, { expiresIn: '10m' });
        const now = new Date();
        event = await Event.create({ title: 'Stage 3 Isolated QA Event', description: 'Temporary fixture for Stage 3 integration verification.', date: new Date(now.getTime() + 60 * 60 * 1000), endDate: new Date(now.getTime() + 3 * 60 * 60 * 1000), location: 'QA Hall, Bengaluru', venue: 'QA Hall', city: 'Bengaluru', organizer: 'Eventora QA', category: 'Technology', totalSeats: 5, availableSeats: 3, ticketPrice: 250, status: 'scheduled' });
        waitEvent = await Event.create({ title: 'Stage 3 Isolated Sold Out QA', description: 'Temporary sold-out waitlist fixture.', date: new Date(now.getTime() + 48 * 60 * 60 * 1000), location: 'QA Room, Pune', venue: 'QA Room', city: 'Pune', organizer: 'Eventora QA', category: 'Community', totalSeats: 1, availableSeats: 0, ticketPrice: 0, status: 'scheduled' });
        testUser = await User.create({ name: ' =HYPERLINK("http://formula.invalid")', email: `stage3.${crypto.randomUUID()}@example.test`, password: crypto.randomBytes(32).toString('hex'), role: 'user', isVerified: true, isDemo: true });
        const testUserToken = jwt.sign({ id: testUser.id }, process.env.JWT_SECRET, { expiresIn: '10m' });
        booking = await Booking.create({ userId: testUser.id, eventId: event.id, quantity: 2, status: 'pending', paymentStatus: 'not_paid', amount: 500, demoId: `stage3-test-${crypto.randomUUID()}` });

        await call(`/dashboard/user/tickets` , { token: testUserToken });
        let ownedTickets = await Ticket.find({ bookingId: booking.id });
        results.pendingBookingIssuesNoTickets = ownedTickets.length === 0;
        if (!results.pendingBookingIssuesNoTickets) throw new Error('A pending booking already received tickets.');

        const confirm = await call(`/bookings/${booking.id}/confirm`, { token: adminToken, method: 'PUT', body: { paymentStatus: 'not_paid' } });
        ownedTickets = await Ticket.find({ bookingId: booking.id }).sort({ seatIndex: 1 });
        createdTicketIds.push(...ownedTickets.map((ticket) => ticket.id));
        results.confirmIssuesPerSeat = confirm.status === 200 && ownedTickets.length === 2 && ownedTickets[0].seatIndex === 1 && ownedTickets[1].seatIndex === 2;
        if (!results.confirmIssuesPerSeat) throw new Error('Confirmed booking did not issue two seat-specific tickets.');

        await mongoose.connection.collection('bookings').updateOne({ _id: booking._id }, { $set: { status: 'pending' } });
        const retryConfirm = await call(`/bookings/${booking.id}/confirm`, { token: adminToken, method: 'PUT', body: { paymentStatus: 'not_paid' } });
        results.issuanceIsIdempotent = retryConfirm.status === 200 && await Ticket.countDocuments({ bookingId: booking.id }) === 2;
        if (!results.issuanceIsIdempotent) throw new Error('Repeated issuance created duplicate seat tickets.');

        const myTickets = await call('/dashboard/user/tickets', { token: testUserToken });
        const ownedTicket = myTickets.data.find((item) => String(item.bookingId?._id) === String(booking.id));
        const otherUser = await User.findOne({ isDemo: true, role: 'user', _id: { $ne: user._id } }).select('_id');
        const otherToken = jwt.sign({ id: otherUser.id }, process.env.JWT_SECRET, { expiresIn: '10m' });
        const denied = await call(`/dashboard/user/tickets/${ownedTicket._id}/present`, { token: otherToken, method: 'POST' });
        const presentation = await call(`/dashboard/user/tickets/${ownedTicket._id}/present`, { token: testUserToken, method: 'POST' });
        results.ownerScope = myTickets.status === 200 && denied.status === 404 && presentation.status === 200 && presentation.data.qrDataUrl.startsWith('data:image/png;base64,') && !('tokenHash' in presentation.data.ticket);
        if (!results.ownerScope) throw new Error('Ticket owner scoping or QR presentation failed.');

        const wrongEvent = await call('/dashboard/admin/tickets/verify', { token: adminToken, method: 'POST', body: { ticketRef: ownedTicket.ticketRef, eventId: waitEvent.id } });
        const concurrent = await Promise.all([call('/dashboard/admin/tickets/check-in', { token: adminToken, method: 'POST', body: { ticketRef: ownedTicket.ticketRef, eventId: event.id } }), call('/dashboard/admin/tickets/check-in', { token: adminToken, method: 'POST', body: { ticketRef: ownedTicket.ticketRef, eventId: event.id } })]);
        results.wrongEventRejected = wrongEvent.status === 409 && wrongEvent.data.reason === 'wrong_event';
        results.concurrentCheckInIsAtomic = concurrent.filter((item) => item.status === 200).length === 1 && concurrent.filter((item) => item.status === 409).length === 1;
        if (!results.wrongEventRejected || !results.concurrentCheckInIsAtomic) throw new Error('Event association or concurrent check-in guard failed.');

        const pdf = await call(`/dashboard/user/tickets/${ownedTicket._id}.pdf`, { token: testUserToken, type: 'buffer' });
        const deniedPdf = await call(`/dashboard/user/tickets/${ownedTicket._id}.pdf`, { token: otherToken, type: 'buffer' });
        results.pdfAuthorizationAndSignature = pdf.status === 200 && pdf.contentType === 'application/pdf' && pdf.data.subarray(0, 4).toString() === '%PDF' && deniedPdf.status === 404;
        if (!results.pdfAuthorizationAndSignature) throw new Error('PDF generation or owner access check failed.');

        const saved = await call(`/dashboard/user/wishlist/${event.id}`, { token: testUserToken, method: 'POST' });
        await call(`/dashboard/user/wishlist/${event.id}`, { token: testUserToken, method: 'POST' });
        const savedItems = await call('/dashboard/user/wishlist', { token: testUserToken });
        results.wishlistDedupes = saved.status === 200 && savedItems.data.filter((item) => item.eventId?._id === event.id).length === 1;
        await call(`/dashboard/user/wishlist/${event.id}`, { token: testUserToken, method: 'DELETE' });
        const joined = await call(`/dashboard/user/waitlist/${waitEvent.id}`, { token: testUserToken, method: 'POST' });
        const joinedAgain = await call(`/dashboard/user/waitlist/${waitEvent.id}`, { token: testUserToken, method: 'POST' });
        const waitItems = await call('/dashboard/user/waitlist', { token: testUserToken });
        results.waitlistDedupes = joined.status === 200 && joinedAgain.status === 200 && waitItems.data.filter((item) => item.eventId?._id === waitEvent.id).length === 1;
        if (!results.wishlistDedupes || !results.waitlistDedupes) throw new Error('Wishlist or waitlist idempotency failed.');

        await OTP.create({ email: testUser.email, otp: '123456', action: 'account_verification', attempts: 0 });
        const wrongAttempts = [];
        for (let attempt = 0; attempt < 5; attempt += 1) wrongAttempts.push(await consumeOneTimeCode(testUser.email, '000000', 'account_verification'));
        results.otpAttemptsAreLimited = wrongAttempts.every((accepted) => accepted === false) && !(await consumeOneTimeCode(testUser.email, '123456', 'account_verification'));
        if (!results.otpAttemptsAreLimited) throw new Error('OTP verification did not lock after five failures.');

        const csv = await call(`/dashboard/admin/attendees/export?eventId=${event.id}`, { token: adminToken });
        results.csvFormulaEscaped = csv.status === 200 && csv.contentType.startsWith('text/csv') && csv.data.includes("' =HYPERLINK") && !csv.data.includes('password');
        if (!results.csvFormulaEscaped) throw new Error('CSV formula escaping or safe projection failed.');

        await call(`/bookings/${booking.id}`, { token: testUserToken, method: 'DELETE' });
        const revoked = await call('/dashboard/admin/tickets/verify', { token: adminToken, method: 'POST', body: { ticketRef: ownedTicket.ticketRef, eventId: event.id } });
        results.cancelInvalidatesTicket = revoked.status === 409 && revoked.data.reason === 'revoked';
        if (!results.cancelInvalidatesTicket) throw new Error('Cancelled booking ticket remained valid.');

        console.log(JSON.stringify({ checks: results, final: 'passed' }, null, 2));
    } finally {
        const eventIds = [event?._id, waitEvent?._id].filter(Boolean);
        const bookingIds = booking?._id ? [booking._id] : [];
        await Promise.all([
            Ticket.deleteMany({ bookingId: { $in: bookingIds } }),
            OTP.deleteMany({ email: testUser?.email }),
            Booking.deleteMany({ _id: { $in: bookingIds } }),
            Wishlist.deleteMany({ userId: testUser?._id }),
            Waitlist.deleteMany({ userId: testUser?._id }),
            Event.deleteMany({ _id: { $in: eventIds } }),
            User.deleteOne({ _id: testUser?._id })
        ]);
        await mongoose.disconnect();
    }
}

if (require.main === module) run().catch(async (error) => { console.error(`Stage 3 integration check failed: ${error.message}`); if (mongoose.connection.readyState) await mongoose.disconnect(); process.exitCode = 1; });
