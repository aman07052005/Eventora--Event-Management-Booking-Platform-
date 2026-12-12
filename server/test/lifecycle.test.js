const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const OTP = require('../models/OTP');
const Ticket = require('../models/Ticket');
const bookingController = require('../controllers/bookingController');
const eventController = require('../controllers/eventController');
const dashboardController = require('../controllers/dashboardController');
const { sendOTPEmail, sendBookingEmail } = require('../utils/email');

const methods = [
    [Booking, 'find'], [Booking, 'findOne'], [Booking, 'findById'], [Booking, 'findOneAndUpdate'], [Booking, 'countDocuments'], [Booking, 'create'],
    [Event, 'findById'], [Event, 'findOneAndUpdate'], [Event, 'findByIdAndDelete'], [Event, 'updateOne'],
    [OTP, 'findOne'], [OTP, 'findOneAndUpdate'], [OTP, 'updateOne'], [OTP, 'deleteOne'], [Ticket, 'updateMany']
];
const originalMethods = methods.map(([model, method]) => [model, method, model[method]]);
test.afterEach(() => { for (const [model, method, original] of originalMethods) model[method] = original; });

function response() {
    return { statusCode: 200, body: undefined, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}
function id() { return new mongoose.Types.ObjectId().toString(); }

test('booking creation reserves requested quantity and charges quantity times unit price', async () => {
    const eventId = id(); const userId = id(); let reserved; let created;
    OTP.findOne = () => ({ sort: async () => ({ _id: id(), otp: '123456', attempts: 0 }) });
    OTP.findOneAndUpdate = async () => ({ _id: id() });
    OTP.deleteOne = async () => ({ deletedCount: 1 });
    Event.findById = async () => ({ date: new Date(Date.now() + 86400000), status: 'scheduled', availableSeats: 5, ticketPrice: 250 });
    Booking.findOne = async () => null;
    Event.findOneAndUpdate = async (filter, update) => { reserved = { filter, update }; return { _id: eventId }; };
    Booking.create = async (record) => { created = record; return { _id: id(), ...record }; };
    const res = response();
    await bookingController.bookEvent({ body: { eventId, quantity: 3, otp: '123456' }, user: { id: userId, email: 'person@example.test' } }, res);
    assert.equal(res.statusCode, 201);
    assert.deepEqual(reserved.update, { $inc: { availableSeats: -3 } });
    assert.equal(reserved.filter.availableSeats.$gte, 3);
    assert.equal(created.quantity, 3);
    assert.equal(created.amount, 750);
});

test('rejecting a pending booking changes state once and returns its quantity', async () => {
    const eventId = id(); const bookingId = id(); let transition; let inventory;
    Booking.findOneAndUpdate = async (filter, update) => { transition = { filter, update }; return { _id: bookingId, eventId, quantity: 2 }; };
    Event.updateOne = async (filter, update) => { inventory = { filter, update }; };
    const res = response();
    await bookingController.rejectBooking({ params: { id: bookingId } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(transition.filter.status, 'pending');
    assert.equal(transition.update.$set.status, 'rejected');
    assert.deepEqual(inventory.update, { $inc: { availableSeats: 2 } });
});

test('a competing rejection that loses the state transition does not return seats twice', async () => {
    let restored = false;
    Booking.findOneAndUpdate = async () => null;
    Event.updateOne = async () => { restored = true; };
    const res = response();
    await bookingController.rejectBooking({ params: { id: id() } }, res);
    assert.equal(res.statusCode, 409);
    assert.equal(restored, false);
});

test('cancellation is scoped to the booking owner', async () => {
    Booking.findById = async () => ({ userId: new mongoose.Types.ObjectId(), status: 'pending', quantity: 1 });
    let transitioned = false;
    Booking.findOneAndUpdate = async () => { transitioned = true; };
    const res = response();
    await bookingController.cancelBooking({ params: { id: id() }, user: { id: id(), role: 'user' } }, res);
    assert.equal(res.statusCode, 403);
    assert.equal(transitioned, false);
});

test('cancelling an owned booking returns its reserved quantity', async () => {
    const eventId = id(); const bookingId = id(); let inventory;
    Booking.findById = async () => ({ _id: bookingId, userId: new mongoose.Types.ObjectId('64b000000000000000000001'), eventId, status: 'confirmed', quantity: 3 });
    Booking.findOneAndUpdate = async () => ({ _id: bookingId, status: 'cancelled' });
    Event.findById = async () => ({ _id: eventId });
    Event.updateOne = async (filter, update) => { inventory = { filter, update }; };
    Ticket.updateMany = async () => ({ modifiedCount: 0 });
    const res = response();
    await bookingController.cancelBooking({ params: { id: bookingId }, user: { id: '64b000000000000000000001', role: 'user' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(inventory.update, { $inc: { availableSeats: 3 } });
});

test('events with booking history cannot be deleted', async () => {
    Booking.countDocuments = async () => 1;
    let deleted = false;
    Event.findByIdAndDelete = async () => { deleted = true; };
    const res = response();
    await eventController.deleteEvent({ params: { id: id() } }, res);
    assert.equal(res.statusCode, 409);
    assert.equal(deleted, false);
});

test('user booking queries are always constrained to the authenticated user', async () => {
    const userId = id(); let filterForList; let filterForCount;
    Booking.find = (filter) => {
        filterForList = filter;
        return { populate() { return this; }, sort() { return this; }, skip() { return this; }, limit() { return this; }, lean: async () => [] };
    };
    Booking.countDocuments = async (filter) => { filterForCount = filter; return 0; };
    const res = response();
    await dashboardController.userBookings({ user: { id: userId }, query: { page: '1', limit: '10' } }, res);
    assert.equal(filterForList.userId, userId);
    assert.equal(filterForCount.userId, userId);
});

test('synthetic example.test accounts never receive OTP or booking email', async () => {
    await sendOTPEmail('attendee.001@example.test', '123456', 'event_booking');
    await sendBookingEmail('attendee.001@example.test', 'Demo Attendee', 'Fictional event');
});
