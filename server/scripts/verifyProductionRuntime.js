const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Booking = require('../models/Booking');
const DemoSession = require('../models/DemoSession');

const origin = process.env.EVENTORA_PRODUCTION_TEST_ORIGIN || '';
const api = `${origin}/api`;
const checks = {};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
async function request(path, { token, method = 'GET', body, headers = {} } = {}) {
    const response = await fetch(`${api}${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, type, data, headers: response.headers };
}

async function main() {
    if (process.env.EVENTORA_STAGE4_TEST_CONFIRM !== 'eventora_stage4') throw new Error('Set the explicit eventora_stage4 test confirmation.');
    const target = new URL(origin);
    if (target.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(target.hostname) || !process.env.MONGO_URI || new URL(process.env.MONGO_URI).pathname !== '/eventora_demo') throw new Error('Production runtime verification is restricted to the loopback Docker demo database.');
    if (!process.env.JWT_SECRET || process.env.NODE_ENV !== 'production') throw new Error('Use the isolated Docker production-mode environment.');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000, maxPoolSize: 3 });
    const sessions = [];
    let expiredSession;
    try {
        assert(mongoose.connection.name === 'eventora_demo', 'Wrong database; refusing runtime checks.');
        const [beforeTickets, beforeBookings] = await Promise.all([Ticket.countDocuments({}), Booking.countDocuments({})]);
        const health = await fetch(`${api}/health`);
        checks.readyHealth = health.status === 200 && (await health.json()).status === 'ok';
        const unknown = await request('/not-a-route');
        checks.api404IsJson = unknown.status === 404 && unknown.type.includes('application/json');
        const frontend = await fetch(`${origin}/events/direct-navigation-check`);
        checks.spaFallback = frontend.status === 200 && (frontend.headers.get('content-type') || '').includes('text/html');
        const coversResponse = await request('/events');
        assert(coversResponse.status === 200 && Array.isArray(coversResponse.data), 'Event discovery API did not return a list.');
        const events = coversResponse.data.filter((event) => event.demoId);
        checks.managedEvents = events.length === 100;
        const imageResults = await Promise.all(events.map(async (event) => {
            const response = await fetch(`${origin}${event.image}`);
            return response.status === 200 && (response.headers.get('content-type') || '').includes('image/svg+xml');
        }));
        checks.allCoversServed = imageResults.length === 100 && imageResults.every(Boolean);
        const security = await fetch(`${api}/health`, { headers: { Origin: 'https://untrusted.example' } });
        checks.securityHeadersAndCors = !security.headers.has('x-powered-by') && Boolean(security.headers.get('content-security-policy')) && !security.headers.has('access-control-allow-origin');
        const registration = await request('/auth/register', { method: 'POST', body: { name: 'Blocked Email Test', email: `stage4-${crypto.randomUUID()}@example.test`, password: 'not-a-real-password' } });
        checks.registrationClosedWithoutVerifiedEmail = registration.status === 503 && /verified email sender/.test(registration.data.message);

        const bookable = events.find((event) => new Date(event.date) > new Date() && event.status !== 'cancelled' && event.availableSeats > 0);
        const soldOut = events.find((event) => new Date(event.date) > new Date() && event.availableSeats === 0);
        assert(bookable, 'No bookable managed demo event exists.');
        const baselineSeats = bookable.availableSeats;
        async function start(role) {
            const result = await request('/demo/session', { method: 'POST', body: { role } });
            assert(result.status === 201 && result.data.role === role, `Could not start isolated ${role} demo.`);
            sessions.push(result.data.token);
            return result.data.token;
        }
        const userA = await start('user');
        const userB = await start('user');
        const adminA = await start('admin');
        const adminB = await start('admin');
        const [initialA, initialB] = await Promise.all([request('/demo/workspace', { token: userA }), request('/demo/workspace', { token: userB })]);
        checks.visitorSessionIsolation = initialA.status === 200 && initialB.status === 200 && initialA.data.bookings.length === 0 && initialB.data.bookings.length === 0;
        const simulation = await request(`/demo/bookings/${bookable._id}`, { token: userA, method: 'POST', body: {} });
        assert(simulation.status === 201 && simulation.data.booking.demo === true, 'The demo booking was not explicitly simulated.');
        const ticketRef = simulation.data.booking.ticketRef;
        const pass = await request(`/demo/tickets/${ticketRef}/present`, { token: userA, method: 'POST', body: {} });
        const pdf = await request(`/demo/tickets/${ticketRef}.pdf`, { token: userA });
        const otherPass = await request(`/demo/tickets/${ticketRef}.pdf`, { token: userB });
        checks.demoPdfAndOwnerScope = pass.status === 200 && pass.data.ticket.demo && pass.data.ticket.status === 'confirmed' && pdf.status === 200 && pdf.type.includes('application/pdf') && pdf.data.subarray(0, 4).toString() === '%PDF' && otherPass.status === 404;
        const otherTicket = await request(`/demo/tickets/${ticketRef}/present`, { token: userB, method: 'POST', body: {} });
        checks.demoWorkspaceDoesNotLeak = otherTicket.status === 404;
        const adminCheck = await request('/demo/admin/tickets/check-in', { token: adminA, method: 'POST', body: { ticketRef: 'EV-DEMO-CHECKIN-01' } });
        const duplicateCheck = await request('/demo/admin/tickets/check-in', { token: adminA, method: 'POST', body: { ticketRef: 'EV-DEMO-CHECKIN-01' } });
        const userCheck = await request('/demo/admin/tickets/check-in', { token: userA, method: 'POST', body: { ticketRef: 'EV-DEMO-CHECKIN-01' } });
        const demoCsv = await request('/demo/admin/attendees/export', { token: adminA });
        const independentAdmin = await request('/demo/workspace', { token: adminB });
        checks.adminDemoIsSimulatedAndIsolated = adminCheck.status === 200 && adminCheck.data.simulated === true && duplicateCheck.status === 409 && userCheck.status === 403 && independentAdmin.data.sampleTicket.status === 'issued';
        checks.demoCsv = demoCsv.status === 200 && demoCsv.type.includes('text/csv') && /fictional demonstration/i.test(demoCsv.data.toString());
        const realTicketRead = await request('/dashboard/user/tickets', { token: userA });
        const realAdminWrite = await request('/events', { token: adminA, method: 'POST', body: { title: 'forbidden', description: 'forbidden', date: new Date(Date.now() + 86400000).toISOString(), location: 'forbidden', category: 'Technology', totalSeats: 1, ticketPrice: 0 } });
        const verifyRealDemoTicket = await request('/dashboard/admin/tickets/verify', { token: adminA, method: 'POST', body: { ticketRef } });
        checks.demoCredentialsRejectedByRealApis = realTicketRead.status === 401 && realAdminWrite.status === 401 && verifyRealDemoTicket.status === 401;
        const refreshedEvents = await request('/events');
        const refreshed = refreshedEvents.data.find((event) => String(event._id) === String(bookable._id));
        checks.baselineAndTicketsUnchanged = refreshed.availableSeats === baselineSeats && (await Ticket.countDocuments({})) === beforeTickets && (await Booking.countDocuments({})) === beforeBookings;

        expiredSession = await DemoSession.create({ role: 'user', expiresAt: new Date(Date.now() - 60_000) });
        const expiredToken = jwt.sign({ id: expiredSession.id, demo: true, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '5m' });
        const expired = await request('/demo/workspace', { token: expiredToken });
        checks.expiredDemoSessionRejected = expired.status === 401;
        assert(Object.values(checks).every(Boolean), `Production checks failed: ${JSON.stringify(checks)}`);
        console.log(JSON.stringify({ checks, baseline: { events: events.length, tickets: beforeTickets, bookings: beforeBookings }, final: 'passed' }, null, 2));
    } finally {
        await DemoSession.deleteMany({ $or: [{ _id: { $in: sessions.map((token) => { try { return jwt.decode(token).id; } catch { return null; } }) } }, ...(expiredSession ? [{ _id: expiredSession._id }] : [])] });
        await mongoose.disconnect();
    }
}

main().catch(async (error) => {
    console.error(`Production runtime verification failed safely: ${error.message}`);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
});
