const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const DemoSession = require('../models/DemoSession');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

const windowMs = 60_000;
const starts = new Map();
const sessionTtlMs = () => Number(process.env.DEMO_SESSION_TTL_MINUTES || 90) * 60 * 1000;
const sessionStartLimit = () => Number(process.env.DEMO_SESSION_RATE_LIMIT || 8);
function rateOk(ip) {
    const now = Date.now(); const previous = (starts.get(ip) || []).filter((stamp) => now - stamp < windowMs);
    if (previous.length >= sessionStartLimit()) return false;
    if (starts.size > 1000) for (const [key, stamps] of starts) if (!stamps.some((stamp) => now - stamp < windowMs)) starts.delete(key);
    previous.push(now); starts.set(ip, previous); return true;
}
function userOnly(req, res, next) { return req.demoSession?.role === 'user' ? next() : res.status(403).json({ message: 'User demo session required' }); }
function adminOnly(req, res, next) { return req.demoSession?.role === 'admin' ? next() : res.status(403).json({ message: 'Admin demo session required' }); }

exports.createSession = async (req, res) => {
    try {
        if (process.env.DEMO_ENABLED === 'false') return res.status(503).json({ message: 'Interactive demos are temporarily unavailable.' });
        if (!rateOk(req.ip)) return res.status(429).json({ message: 'Too many demo sessions. Try again shortly.' });
        const role = req.body.role;
        if (!['user', 'admin'].includes(role)) return res.status(400).json({ message: 'Choose the user or admin demonstration' });
        const expiresAt = new Date(Date.now() + sessionTtlMs());
        const session = await DemoSession.create({ role, expiresAt });
        const token = jwt.sign({ id: session.id, demo: true, role }, process.env.JWT_SECRET, { expiresIn: `${Number(process.env.DEMO_SESSION_TTL_MINUTES || 90)}m` });
        res.status(201).json({ token, role, name: role === 'admin' ? 'Demo Organizer' : 'Demo Attendee', email: 'fictional-session@eventora.demo', isDemoSession: true, expiresAt });
    } catch { res.status(500).json({ message: 'Could not start the demonstration' }); }
};

exports.attach = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
        if (!token) return res.status(401).json({ message: 'Not authorized' });
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded.demo) return res.status(403).json({ message: 'A demo session is required' });
        const session = await DemoSession.findOne({ _id: decoded.id, role: decoded.role, expiresAt: { $gt: new Date() } });
        if (!session) return res.status(401).json({ message: 'Demo session expired. Start a new demo.' });
        req.demoSession = session;
        req.user = { id: session.id, _id: session._id, role: session.role, name: session.role === 'admin' ? 'Demo Organizer' : 'Demo Attendee', email: 'fictional-session@eventora.demo', isDemoSession: true };
        next();
    } catch { res.status(401).json({ message: 'Demo session expired or invalid' }); }
};

exports.userOnly = userOnly;
exports.adminOnly = adminOnly;
exports.workspace = async (req, res) => {
    try {
        const [events, managedEvents, managedBookings] = await Promise.all([
            Event.find({ demoId: { $exists: true } }).sort({ date: 1 }).limit(100).select('demoId title date city location venue category image ticketPrice availableSeats totalSeats status').lean(),
            Event.countDocuments({ demoId: { $exists: true } }),
            Booking.countDocuments({ demoId: { $exists: true } })
        ]);
        res.json({ role: req.demoSession.role, expiresAt: req.demoSession.expiresAt, baseline: { fictional: true, events: managedEvents, bookings: managedBookings }, events, bookings: req.demoSession.bookings, wishlist: req.demoSession.wishlist, waitlist: req.demoSession.waitlist, sampleTicket: { ticketRef: 'EV-DEMO-CHECKIN-01', eventName: 'Eventora Live Demo', status: req.demoSession.sampleCheckedIn ? 'checked_in' : 'issued' } });
    } catch { res.status(500).json({ message: 'Could not load the demo workspace' }); }
};

exports.book = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
        const event = await Event.findOne({ _id: req.params.eventId, demoId: { $exists: true }, status: 'scheduled', date: { $gt: new Date() }, availableSeats: { $gt: 0 } }).select('title date city image category ticketPrice');
        if (!event) return res.status(409).json({ message: 'Choose an upcoming bookable demonstration event' });
        const bookingRef = `DM-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
        const booking = { bookingRef, eventId: event.id, title: event.title, date: event.date, city: event.city, category: event.category, image: event.image, quantity: 1, status: 'confirmed', demo: true, ticketRef: `TK-${crypto.randomBytes(5).toString('hex').toUpperCase()}` };
        const updated = await DemoSession.findOneAndUpdate({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() }, $expr: { $lt: [{ $size: '$bookings' }, 20] } }, { $push: { bookings: booking } }, { returnDocument: 'after' });
        if (!updated) return res.status(429).json({ message: 'This demo workspace has reached its booking limit' });
        res.status(201).json({ message: 'Simulated booking confirmed. No seats or money were changed.', booking });
    } catch { res.status(500).json({ message: 'Could not make the sample booking' }); }
};

exports.cancel = async (req, res) => {
    try {
        const updated = await DemoSession.findOneAndUpdate({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() }, 'bookings.bookingRef': req.params.bookingRef }, { $pull: { bookings: { bookingRef: req.params.bookingRef } } }, { returnDocument: 'after' });
        if (!updated) return res.status(404).json({ message: 'Demo booking not found' });
        res.json({ message: 'Simulated booking cancelled in this demo workspace' });
    } catch { res.status(500).json({ message: 'Could not cancel this demo booking' }); }
};

exports.wishlist = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.eventId)) return res.status(400).json({ message: 'Invalid event id' });
    const event = await Event.findOne({ _id: req.params.eventId, demoId: { $exists: true }, date: { $gt: new Date() } }).select('title date city image category');
    if (!event) return res.status(404).json({ message: 'Upcoming demo event not found' });
    const updated = await DemoSession.findOneAndUpdate({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() }, 'wishlist.eventId': { $ne: event.id }, $expr: { $lt: [{ $size: '$wishlist' }, 20] } }, { $push: { wishlist: { eventId: event.id, title: event.title, date: event.date, city: event.city, image: event.image, category: event.category } } }, { returnDocument: 'after' });
    res.json({ message: updated ? 'Saved in this demo workspace' : 'Already saved or demo limit reached' });
};

exports.removeWishlist = async (req, res) => { try { await DemoSession.updateOne({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() } }, { $pull: { wishlist: { eventId: req.params.eventId } } }); res.json({ message: 'Removed from this demo workspace' }); } catch { res.status(500).json({ message: 'Could not remove this demo event' }); } };
exports.joinWaitlist = async (req, res) => {
    const event = await Event.findOne({ _id: req.params.eventId, demoId: { $exists: true }, status: 'scheduled', date: { $gt: new Date() }, availableSeats: 0 }).select('title date city');
    if (!event) return res.status(409).json({ message: 'Choose an upcoming sold-out demonstration event' });
    const updated = await DemoSession.findOneAndUpdate({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() }, 'waitlist.eventId': { $ne: event.id }, $expr: { $lt: [{ $size: '$waitlist' }, 20] } }, { $push: { waitlist: { eventId: event.id, title: event.title, date: event.date, city: event.city, joinedAt: new Date() } } }, { returnDocument: 'after' });
    res.json({ message: updated ? 'Joined the simulated waitlist. Admission is not guaranteed.' : 'Already listed or demo limit reached' });
};
exports.leaveWaitlist = async (req, res) => { try { await DemoSession.updateOne({ _id: req.demoSession.id, role: 'user', expiresAt: { $gt: new Date() } }, { $pull: { waitlist: { eventId: req.params.eventId } } }); res.json({ message: 'Removed from this demo waitlist' }); } catch { res.status(500).json({ message: 'Could not update this demo waitlist' }); } };

exports.demoTicketPresent = async (req, res) => {
  try {
    const booking = req.demoSession.bookings.find((item) => item.ticketRef === req.params.ticketRef);
    if (!booking) return res.status(404).json({ message: 'Ticket not found in this demo workspace' });
    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await DemoSession.updateOne({ _id: req.demoSession.id, 'bookings.ticketRef': req.params.ticketRef }, { $set: { 'bookings.$.tokenHash': tokenHash } });
    const qrDataUrl = await QRCode.toDataURL(token, { width: 240, margin: 1, errorCorrectionLevel: 'M' });
    res.json({ ticket: { ...booking, holder: 'Demo Attendee', status: 'confirmed', demo: true }, verificationToken: token, qrDataUrl });
  } catch { res.status(500).json({ message: 'Could not prepare the demo ticket' }); }
};

exports.demoTicketPdf = async (req, res) => {
  try {
    const booking = req.demoSession.bookings.find((item) => item.ticketRef === req.params.ticketRef);
    if (!booking) return res.status(404).json({ message: 'Ticket not found in this demo workspace' });
    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await DemoSession.updateOne({ _id: req.demoSession.id, 'bookings.ticketRef': req.params.ticketRef }, { $set: { 'bookings.$.tokenHash': tokenHash } });
    const qr = await QRCode.toBuffer(token, { width: 300, margin: 1 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="eventora-demo-${req.params.ticketRef}.pdf"`);
    const pdf = new PDFDocument({ size: 'A5', margin: 34, info: { Title: `Fictional Eventora ticket ${req.params.ticketRef}`, Author: 'Eventora' } });
    pdf.pipe(res); pdf.rect(0, 0, 425, 120).fill('#19162f');
    pdf.fillColor('#c4b5fd').fontSize(10).text('EVENTORA  /  DIGITAL EVENT PASSPORT', 34, 34);
    pdf.fillColor('#fff').font('Helvetica-Bold').fontSize(24).text(booking.title, 34, 56, { width: 350, height: 52, ellipsis: true });
    pdf.fillColor('#17152e').fontSize(12).text('DEMONSTRATION PASS', 34, 145);
    pdf.font('Helvetica').fontSize(10).fillColor('#475569').text(`Date: ${new Date(booking.date).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`, 34, 180);
    pdf.text(`Venue: ${booking.city}`, 34, 204); pdf.text(`Holder: Demo Attendee`, 34, 228);
    pdf.text(`Booking reference: ${booking.bookingRef}`, 34, 252); pdf.text(`Ticket reference: ${booking.ticketRef}`, 34, 276);
    pdf.image(qr, 292, 176, { width: 96, height: 96 });
    pdf.fontSize(8).fillColor('#64748b').text('Fictional demonstration ticket · No payment processed', 34, 455, { width: 357, align: 'center' });
    pdf.end();
  } catch { if (!res.headersSent) res.status(500).json({ message: 'Could not create the demo PDF' }); else res.end(); }
};

exports.adminVerify = async (req, res) => {
    const isSample = req.body.ticketRef === 'EV-DEMO-CHECKIN-01';
    if (!isSample) return res.status(404).json({ valid: false, message: 'Only the labelled sample ticket is available in the demo workspace' });
    res.json({ valid: !req.demoSession.sampleCheckedIn, alreadyCheckedIn: req.demoSession.sampleCheckedIn, ticketRef: req.body.ticketRef, event: 'Eventora Live Demo', simulated: true });
};
exports.adminCheckin = async (req, res) => {
    if (req.body.ticketRef !== 'EV-DEMO-CHECKIN-01') return res.status(404).json({ valid: false, message: 'Only the labelled sample ticket is available in the demo workspace' });
    const updated = await DemoSession.findOneAndUpdate({ _id: req.demoSession.id, role: 'admin', expiresAt: { $gt: new Date() }, sampleCheckedIn: false }, { $set: { sampleCheckedIn: true } }, { returnDocument: 'after' });
    if (!updated) return res.status(409).json({ valid: false, message: 'Sample ticket was already checked in' });
    res.json({ valid: true, simulated: true, ticketRef: req.body.ticketRef, event: 'Eventora Live Demo', checkedInAt: new Date() });
};

exports.adminCsv = async (req, res) => {
    const status = req.demoSession.sampleCheckedIn ? 'checked in' : 'issued';
    const rows = [
        ['Ticket reference','Attendee','Event','Booking status','Ticket status','Check-in status','Dataset'],
        ['EV-DEMO-CHECKIN-01','Demo Sample Attendee','Eventora Live Demo','confirmed',status,status === 'checked in' ? 'checked in' : 'not checked in','fictional demonstration']
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="eventora-demo-attendance.csv"');
    res.send(`\uFEFF${rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n')}`);
};
