import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const clientRoot = fileURLToPath(new URL('../', import.meta.url));
const appUrl = process.env.EVENTORA_TEST_URL || 'http://127.0.0.1:4173';
const cdpUrl = process.env.EVENTORA_CDP_URL || 'http://127.0.0.1:9222';
let viteProcess;

async function waitForServer() {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        try { if ((await fetch(appUrl)).ok) return; } catch { /* Vite is still starting. */ }
        await delay(250);
    }
    throw new Error(`Vite did not become available at ${appUrl}`);
}

async function ensureServer() {
    try { if ((await fetch(appUrl)).ok) return; } catch { /* Start a local Vite server below. */ }
    viteProcess = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4173', '--strictPort', '--configLoader', 'runner'], { cwd: clientRoot, stdio: 'ignore', windowsHide: true });
    await waitForServer();
}

class DevTools {
    constructor(url) {
        this.socket = new WebSocket(url);
        this.nextId = 0;
        this.pending = new Map();
        this.listeners = new Map();
        this.ready = new Promise((resolve, reject) => {
            this.socket.addEventListener('open', resolve, { once: true });
            this.socket.addEventListener('error', reject, { once: true });
        });
        this.socket.addEventListener('message', (event) => {
            const message = JSON.parse(event.data);
            if (message.id) {
                const pending = this.pending.get(message.id);
                if (!pending) return;
                this.pending.delete(message.id);
                if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message}`));
                else pending.resolve(message.result);
                return;
            }
            const handlers = this.listeners.get(message.method) || [];
            for (const handler of handlers) handler(message.params, message.sessionId);
        });
    }

    async send(method, params = {}, sessionId) {
        await this.ready;
        const id = ++this.nextId;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 10000);
            this.pending.set(id, {
                method,
                resolve: (value) => { clearTimeout(timer); resolve(value); },
                reject: (error) => { clearTimeout(timer); reject(error); },
            });
            this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
        });
    }

    on(method, listener) {
        this.listeners.set(method, [...(this.listeners.get(method) || []), listener]);
    }

    close() { this.socket.close(); }
}

const ids = Array.from({ length: 12 }, (_, index) => `64a0000000000000000000${String(index + 1).padStart(2, '0')}`);
const events = ids.map((id, index) => ({
    _id: id,
    title: `Action Test Event ${String.fromCharCode(65 + index)}`,
    description: 'Fictional browser test event',
    category: 'Technology',
    date: '2027-06-15T12:00:00.000Z',
    endDate: '2027-06-15T14:00:00.000Z',
    location: `Test Hall, City ${index + 1}`,
    city: `City ${index + 1}`,
    image: '/images/events/eventora-demo-01-01.svg',
    status: 'scheduled',
    eventStatus: 'upcoming',
    totalSeats: 40,
    availableSeats: 40,
    ticketPrice: index === 0 ? 0 : 500,
    createdBy: { name: 'Test Organizer' },
}));
const sessions = new Map();
const requestCounts = new Map();
const failingWishlistIds = new Set();
const failingBookingIds = new Set();
const requestPauses = new Set();
const sleepFor = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function waitForRequestCount(key, expected, timeout = 4000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
        if ((requestCounts.get(key) || 0) >= expected) return;
        await delay(20);
    }
    throw new Error(`Timed out waiting for mock request ${key} (${expected})`);
}

function sessionFor(request) {
    const auth = Object.entries(request.headers || {}).find(([name]) => name.toLowerCase() === 'authorization')?.[1] || '';
    const token = auth.replace(/^Bearer\s+/i, '') || 'guest';
    if (!sessions.has(token)) sessions.set(token, { wishlist: new Set(), bookings: [], waitlist: [] });
    return sessions.get(token);
}

function findEvent(id) { return events.find((event) => event._id === id); }
function wishlistRows(session) {
    return [...session.wishlist].map((id) => ({ _id: `wish-${id}`, eventId: findEvent(id), createdAt: new Date().toISOString() }));
}

async function mockApi(devtools, sessionId, params) {
    const request = params.request;
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, '');
    const method = request.method;
    const key = `${method} ${path}`;
    requestCounts.set(key, (requestCounts.get(key) || 0) + 1);
    const session = sessionFor(request);
    let status = 200;
    let value = { message: 'OK' };

    if (path === '/events' && method === 'GET') value = events;
    else if (path.startsWith('/events/') && method === 'GET') {
        const event = findEvent(path.split('/').pop());
        if (event) value = event; else { status = 404; value = { message: 'Not found' }; }
    } else if (path === '/demo/workspace' && method === 'GET') {
        value = { role: 'user', expiresAt: '2030-01-01T00:00:00.000Z', baseline: { events: 12, bookings: 500 }, events, bookings: session.bookings, wishlist: [...session.wishlist].map((id) => ({ eventId: id, ...findEvent(id) })), waitlist: session.waitlist, sampleTicket: { ticketRef: 'DEMO-TEST', eventName: 'Test Event', status: 'issued' } };
    } else if (path.match(/^\/demo\/wishlist\/[a-f0-9]{24}$/i) && method === 'POST') {
        const id = path.split('/').pop();
        await sleepFor(350);
        if (failingWishlistIds.has(id)) { failingWishlistIds.delete(id); status = 503; value = { message: 'Test service unavailable' }; }
        else { session.wishlist.add(id); value = { message: 'Saved in this demo workspace' }; }
    } else if (path.match(/^\/demo\/wishlist\/[a-f0-9]{24}$/i) && method === 'DELETE') {
        await sleepFor(250); session.wishlist.delete(path.split('/').pop()); value = { message: 'Removed from this demo workspace' };
    } else if (path.match(/^\/demo\/bookings\/[a-f0-9]{24}$/i) && method === 'POST') {
        await sleepFor(300);
        const id = path.split('/').pop();
        const event = findEvent(id);
        const booking = { eventId: id, title: event.title, bookingRef: `TEST-${id.slice(-4)}`, ticketRef: `T-${id.slice(-4)}`, status: 'confirmed', demo: true };
        if (!session.bookings.some((entry) => entry.eventId === id)) session.bookings.push(booking);
        value = { message: 'Simulated booking confirmed', booking };
        status = 201;
    } else if (path === '/dashboard/user/wishlist' && method === 'GET') value = wishlistRows(session);
    else if (path.match(/^\/dashboard\/user\/wishlist\/[a-f0-9]{24}$/i) && method === 'POST') {
        const id = path.split('/').pop(); await sleepFor(250); session.wishlist.add(id); value = { message: 'Saved to your wishlist' };
    } else if (path.match(/^\/dashboard\/user\/wishlist\/[a-f0-9]{24}$/i) && method === 'DELETE') {
        const id = path.split('/').pop(); await sleepFor(250); session.wishlist.delete(id); value = { message: 'Removed from your wishlist' };
    } else if (path === '/dashboard/user/bookings' && method === 'GET') {
        const search = url.searchParams.get('search');
        const filtered = session.bookings.filter((booking) => !search || booking.eventId === search);
        value = { items: filtered.map((booking) => ({ ...booking, eventId: findEvent(booking.eventId), bookedAt: new Date().toISOString(), quantity: 1 })), page: 1, limit: 50, total: filtered.length, pages: filtered.length ? 1 : 0 };
    } else if (path === '/bookings/send-otp' && method === 'POST') value = { message: 'Test OTP sent' };
    else if (path === '/bookings' && method === 'POST') {
        const id = JSON.parse(request.postData || '{}').eventId;
        if (failingBookingIds.has(id)) {
            failingBookingIds.delete(id); status = 503; value = { message: 'Test booking service unavailable' };
        } else {
            const booking = { _id: `booking-${id}`, eventId: id, status: 'pending', quantity: 1 };
            session.bookings.push(booking);
            value = { message: 'Booking request submitted', booking };
            status = 201;
        }
    } else if (path === '/dashboard/user/overview' && method === 'GET') value = { metrics: {}, nextEvent: null, recentBookings: [] };
    else if (path === '/dashboard/user/recommendations' && method === 'GET') value = [];
    else if (path === '/dashboard/user/calendar' && method === 'GET') value = [];
    else if (path === '/dashboard/user/tickets' && method === 'GET') value = [];
    else if (path === '/dashboard/user/waitlist' && method === 'GET') value = [];
    else if (path.startsWith('/demo/waitlist/') && method === 'POST') value = { message: 'Joined the simulated waitlist' };
    else { status = 404; value = { message: `Unmocked local test route: ${method} ${path}` }; }

    const body = Buffer.from(JSON.stringify(value)).toString('base64');
    await devtools.send('Fetch.fulfillRequest', {
        requestId: params.requestId,
        responseCode: status,
        responseHeaders: [
            { name: 'Content-Type', value: 'application/json; charset=utf-8' },
            { name: 'Cache-Control', value: 'no-store' },
        ],
        body,
    }, sessionId);
}

async function main() {
    let devtools;
    let targetId;
    let pageSession;
    try {
        await ensureServer();
        const version = await fetch(`${cdpUrl}/json/version`).then((response) => response.json());
        devtools = new DevTools(version.webSocketDebuggerUrl);
        await devtools.ready;
        ({ targetId } = await devtools.send('Target.createTarget', { url: 'about:blank' }));
        ({ sessionId: pageSession } = await devtools.send('Target.attachToTarget', { targetId, flatten: true }));
        devtools.on('Fetch.requestPaused', (params, eventSession) => {
            if (!params.request.url.includes('/api/')) {
                devtools.send('Fetch.continueRequest', { requestId: params.requestId }, eventSession).catch(() => {});
                return;
            }
            const task = mockApi(devtools, eventSession, params);
            requestPauses.add(task);
            task.then(() => requestPauses.delete(task), (error) => {
                requestPauses.delete(task);
                console.error(`Browser API mock failed: ${error.message}`);
            });
        });
        await devtools.send('Page.enable', {}, pageSession);
        await devtools.send('Runtime.enable', {}, pageSession);
        await devtools.send('Fetch.enable', { patterns: [{ urlPattern: '*://*/api/*', requestStage: 'Request' }] }, pageSession);
        await devtools.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, pageSession);
        await devtools.send('Page.navigate', { url: appUrl }, pageSession);
        const evaluate = async (expression) => {
            const result = await devtools.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, pageSession);
            if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser expression failed');
            return result.result.value;
        };
        const waitUntil = async (expression, label, timeout = 7000) => {
            const started = Date.now();
            while (Date.now() - started < timeout) {
                if (await evaluate(`Boolean(${expression})`)) return;
                await delay(100);
            }
            throw new Error(`Timed out waiting for ${label}`);
        };
        const navigate = async (path) => {
            await devtools.send('Page.navigate', { url: `${appUrl}${path}` }, pageSession);
            await waitUntil(`document.readyState === 'complete'`, 'document load');
        };
        const setSession = async (kind, token) => {
            const user = kind === 'demo'
                ? { name: 'Browser Test Attendee', email: 'fictional-session@eventora.demo', role: 'user', isDemoSession: true, token }
                : { name: 'Browser Test User', email: 'browser-test@example.invalid', role: 'user', id: 'browser-test-user', token };
            await evaluate(`localStorage.setItem('token', ${JSON.stringify(token)}); localStorage.setItem('userInfo', ${JSON.stringify(JSON.stringify(user))});`);
        };
        const setAdminDemo = async () => {
            const token = 'browser-admin-demo-session';
            const user = { name: 'Browser Test Demo Organizer', email: 'fictional-session@eventora.demo', role: 'admin', isDemoSession: true, token };
            await evaluate(`localStorage.setItem('token', ${JSON.stringify(token)}); localStorage.setItem('userInfo', ${JSON.stringify(JSON.stringify(user))});`);
        };
        const buttonFor = (title, saved) => {
            const prefix = saved ? 'Remove ' : 'Save ';
            return `Array.from(document.querySelectorAll('button[aria-label]')).find((button) => button.getAttribute('aria-label').startsWith(${JSON.stringify(prefix)}) && button.getAttribute('aria-label').includes(${JSON.stringify(title)}))`;
        };
        const demoButtonFor = (title, label) => `Array.from(document.querySelectorAll('article')).find((card) => card.querySelector('h3')?.textContent === ${JSON.stringify(title)})?.querySelectorAll('button') && Array.from(Array.from(document.querySelectorAll('article')).find((card) => card.querySelector('h3')?.textContent === ${JSON.stringify(title)}).querySelectorAll('button')).find((button) => button.textContent.trim().includes(${JSON.stringify(label)}))`;

        await waitUntil(`document.querySelector('a[href="/events"]')`, 'Eventora navigation');
        await setSession('demo', 'browser-demo-session-a');
        await navigate('/events');
        await waitUntil(`document.querySelectorAll('.event-card').length >= 5 && document.querySelector('[aria-label^="Save Action Test Event"]')`, 'five rendered event cards');
        await waitUntil(`document.querySelectorAll('button[aria-label^="Save Action Test Event"]:disabled').length === 0`, 'wishlist hydration');

        const titles = events.slice(0, 5).map((event) => event.title);
        await evaluate(`${buttonFor(titles[0], false)}.click(); ${buttonFor(titles[1], false)}.click(); true`);
        await waitUntil(`${buttonFor(titles[0], false)}?.disabled && ${buttonFor(titles[1], false)}?.disabled`, 'independent per-event loading states');
        assert.equal(await evaluate(`${buttonFor(titles[2], false)}?.disabled`), false, 'other event wishlist buttons stay interactive');
        await waitForRequestCount(`POST /demo/wishlist/${ids[0]}`, 1);
        await waitForRequestCount(`POST /demo/wishlist/${ids[1]}`, 1);
        assert.equal(requestCounts.get(`POST /demo/wishlist/${ids[0]}`), 1);
        assert.equal(requestCounts.get(`POST /demo/wishlist/${ids[1]}`), 1);
        await waitUntil(`${buttonFor(titles[0], true)} && ${buttonFor(titles[1], true)}`, 'wishlist saves to finish');
        assert.equal(await evaluate(`${buttonFor(titles[2], false)}?.getAttribute('aria-pressed')`), 'false');

        await evaluate(`(() => { const button = ${buttonFor(titles[2], false)}; button.click(); button.click(); return true; })()`);
        await waitUntil(`${buttonFor(titles[2], true)}`, 'rapid repeated save');
        await waitForRequestCount(`POST /demo/wishlist/${ids[2]}`, 1);
        assert.equal(requestCounts.get(`POST /demo/wishlist/${ids[2]}`), 1, 'rapid clicks create one request for the event');

        await evaluate(`${buttonFor(titles[1], true)}.click(); true`);
        await waitUntil(`${buttonFor(titles[1], false)} && ${buttonFor(titles[0], true)}`, 'only the selected event removed');
        assert.equal(await evaluate(`${buttonFor(titles[0], true)}?.getAttribute('aria-pressed')`), 'true');

        failingWishlistIds.add(ids[3]);
        await evaluate(`${buttonFor(titles[3], false)}.click(); true`);
        await waitUntil(`document.querySelector('.eventora-toast--error')`, 'failed wishlist action toast');
        assert.equal(await evaluate(`${buttonFor(titles[3], false)}?.getAttribute('aria-pressed')`), 'false', 'failed save leaves wishlist unchanged');
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.eventora-toast-region')).position`), 'fixed');
        await evaluate(`window.scrollTo(0, document.body.scrollHeight)`);
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.eventora-toast-region')).position`), 'fixed', 'toast remains viewport-fixed while scrolled');
        const desktopToastAlignment = await evaluate(`({ align: getComputedStyle(document.querySelector('.eventora-toast-region')).alignItems, right: getComputedStyle(document.querySelector('.eventora-toast-region')).right })`);
        assert.ok(['flex-end', 'flow-end'].includes(desktopToastAlignment.align) && desktopToastAlignment.right !== 'auto', 'desktop notifications stack at the upper-right edge');
        await evaluate(`document.querySelector('.eventora-toast--error .eventora-toast__dismiss')?.click()`);

        await evaluate(`${buttonFor(titles[3], false)}.click(); true`);
        await waitUntil(`${buttonFor(titles[3], true)}`, 'toast timeout save completion');
        await waitUntil(`!document.querySelector('.eventora-toast')`, 'automatic toast dismissal', 5200);

        for (const [index, label, theme] of [[0, 'Classic Light', 'classic'], [1, 'Midnight Dark', 'midnight'], [2, 'Lavender Mist', 'lavender']]) {
            const themeTitle = events[index + 4].title;
            await evaluate(`document.querySelector('button[aria-label="Use ${label} theme"]')?.click()`);
            assert.equal(await evaluate(`document.documentElement.dataset.theme`), theme);
            await evaluate(`${buttonFor(themeTitle, false)}.click(); true`);
            await waitUntil(`${buttonFor(themeTitle, true)}`, `${label} wishlist action`);
            const toastColors = await evaluate(`({ position: getComputedStyle(document.querySelector('.eventora-toast-region')).position, background: getComputedStyle(document.querySelector('.eventora-toast')).backgroundColor })`);
            assert.equal(toastColors.position, 'fixed');
            assert.notEqual(toastColors.background, 'rgba(0, 0, 0, 0)', `${label} toast has a visible background`);
            await evaluate(`document.querySelector('.eventora-toast__dismiss')?.click()`);
        }

        await setSession('demo', 'browser-demo-session-b');
        await navigate('/events');
        await waitUntil(`${buttonFor(titles[0], false)} && document.querySelectorAll('.event-card').length >= 5`, 'second demo session catalog');
        assert.equal(await evaluate(`${buttonFor(titles[0], false)}?.getAttribute('aria-pressed')`), 'false', 'wishlist state from another demo session is not visible');
        await setAdminDemo();
        await navigate(`/events/${ids[0]}`);
        await waitUntil(`document.body.innerText.includes('Request a place')`, 'administrator demo event details');
        const demoBookingCount = requestCounts.get(`POST /demo/bookings/${ids[0]}`) || 0;
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Request a place'))?.click(); true`);
        await waitUntil(`document.querySelector('.eventora-toast--warning')`, 'read-only admin demo warning');
        assert.equal(requestCounts.get(`POST /demo/bookings/${ids[0]}`) || 0, demoBookingCount, 'admin demo cannot create a user demo booking');
        await evaluate(`document.querySelector('.eventora-toast--warning .eventora-toast__dismiss')?.click()`);

        await devtools.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, pageSession);
        const mobileLayout = await evaluate(`({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, toastPosition: getComputedStyle(document.querySelector('.eventora-toast-region')).position })`);
        assert.equal(mobileLayout.width, 390);
        assert.ok(mobileLayout.documentWidth <= mobileLayout.width, `mobile layout overflows (${mobileLayout.documentWidth}px)`);
        assert.equal(mobileLayout.toastPosition, 'fixed');
        await devtools.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, pageSession);
        await setSession('demo', 'browser-demo-session-a');
        await navigate('/events');
        await waitUntil(`${buttonFor(events[7].title, false)} && document.querySelectorAll('.event-card').length >= 5`, 'reduced motion theme view');
        await evaluate(`${buttonFor(events[7].title, false)}.click(); true`);
        await waitUntil(`${buttonFor(events[7].title, true)}`, 'reduced-motion toast');
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.eventora-toast')).animationName`), 'none', 'toast animation respects reduced-motion preference');
        await devtools.send('Emulation.setEmulatedMedia', {}, pageSession);

        await setSession('demo', 'browser-demo-session-a');
        await devtools.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, pageSession);
        await navigate('/demo/workspace');
        await waitUntil(`${demoButtonFor(titles[0], 'Try booking')} && ${demoButtonFor(titles[1], 'Try booking')} && ${demoButtonFor(titles[4], 'Saved')}`, 'demo workspace event actions and synchronized wishlist');
        await waitUntil(`${demoButtonFor(titles[0], 'Saved')}?.disabled === false`, 'demo wishlist hydration');
        const wishlistBCountBefore = requestCounts.get(`POST /demo/wishlist/${ids[1]}`) || 0;
        const rapidDemoBookings = await evaluate(`(() => { const eventA = ${demoButtonFor(titles[0], 'Try booking')}; eventA.click(); eventA.click(); const saveB = ${demoButtonFor(titles[1], 'Save')}; const saveWasEnabled = Boolean(saveB && !saveB.disabled); saveB?.click(); return saveWasEnabled; })()`);
        assert.equal(rapidDemoBookings, true, 'one event booking does not disable its separate wishlist action');
        await waitUntil(`${demoButtonFor(titles[0], 'Working')}?.disabled`, 'per-event demo booking loading state');
        assert.equal(await evaluate(`${demoButtonFor(titles[1], 'Try booking')}?.disabled`), false, 'booking event A leaves event B active');
        assert.equal(await evaluate(`${demoButtonFor(titles[2], 'Try booking')}?.disabled`), false, 'booking event A or B leaves event C active');
        assert.equal(await evaluate(`${demoButtonFor(titles[3], 'Try booking')}?.disabled`), false, 'booking event A or B leaves event D active');
        assert.equal(await evaluate(`${demoButtonFor(titles[4], 'Try booking')}?.disabled`), false, 'booking event A or B leaves event E active');
        await waitForRequestCount(`POST /demo/bookings/${ids[0]}`, 1);
        await waitForRequestCount(`POST /demo/wishlist/${ids[1]}`, wishlistBCountBefore + 1);
        assert.equal(requestCounts.get(`POST /demo/bookings/${ids[0]}`), 1, 'demo double-click submits one booking request');
        assert.equal(requestCounts.get(`POST /demo/bookings/${ids[1]}`) || 0, 0, 'unrelated event B was not booked');
        await waitUntil(`${demoButtonFor(titles[0], 'Booked in this demo')} && ${demoButtonFor(titles[1], 'Try booking')} && ${demoButtonFor(titles[1], 'Saved')}`, 'demo actions and wishlist state refresh');
        assert.equal(requestCounts.get(`POST /demo/wishlist/${ids[1]}`), wishlistBCountBefore + 1, 'saving through demo workspace uses a single request');
        assert.equal(await evaluate(`${demoButtonFor(titles[0], 'Saved')}?.getAttribute('aria-pressed')`), 'true', 'the existing saved event remains independently saved');

        await navigate(`/events/${ids[0]}`);
        await waitUntil(`document.body.innerText.includes('Demo booking simulated')`, 'demo workspace booking synchronizes to event detail');
        assert.equal(await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Demo booking simulated'))?.disabled`), true);
        await waitUntil(`Array.from(document.querySelectorAll('button[aria-pressed="true"]')).some((button) => button.textContent.includes('Saved'))`, 'shared wishlist state on event detail');
        await evaluate(`document.querySelector('a[href="/events/${ids[1]}"]')?.click(); true`);
        await waitUntil(`document.querySelector('h1')?.textContent === ${JSON.stringify(titles[1])}`, 'React Router event change');
        assert.ok(await evaluate(`document.body.innerText.includes('Request a place')`), 'the second event remains bookable');
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Request a place'))?.click(); true`);
        await waitUntil(`document.body.innerText.includes('Demo booking simulated')`, 'event detail demo booking action');
        await waitForRequestCount(`POST /demo/bookings/${ids[1]}`, 1);
        assert.equal(requestCounts.get(`POST /demo/bookings/${ids[1]}`), 1, 'event detail booking submits one request');
        await evaluate(`document.querySelector('a[href="/events/${ids[0]}"]')?.click(); true`);
        await waitUntil(`document.querySelector('h1')?.textContent === ${JSON.stringify(titles[0])}`, 'return to first event');
        await waitUntil(`document.body.innerText.includes('Demo booking simulated')`, 'first event booking restored from server response');
        await evaluate(`document.querySelector('a[href="/events/${ids[2]}"]')?.click(); true`);
        await waitUntil(`document.querySelector('h1')?.textContent === ${JSON.stringify(titles[2])}`, 'third demo event');
        assert.ok(await evaluate(`document.body.innerText.includes('Request a place')`), 'a booking on event B does not change event C');

        await setSession('real', 'browser-real-user');
        await navigate('/events');
        await waitUntil(`document.querySelectorAll('.event-card').length >= 5`, 'real user discovery list');
        await waitUntil(`document.querySelectorAll('button[aria-label^="Save Action Test Event"]:disabled').length === 0`, 'real user wishlist hydration');
        await evaluate(`${buttonFor(titles[4], false)}.click(); true`);
        await waitUntil(`${buttonFor(titles[4], true)}`, 'real user save');
        await navigate('/dashboard');
        await waitUntil(`document.querySelector('button[aria-current]')`, 'user dashboard');
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Wishlist & waitlist'))?.click(); true`);
        await waitUntil(`document.body.innerText.includes(${JSON.stringify(titles[4])})`, 'saved item visible in user dashboard');
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Remove')?.click(); true`);
        await waitUntil(`!document.body.innerText.includes(${JSON.stringify(titles[4])})`, 'wishlist removal reflected in dashboard');
        await navigate('/events');
        await waitUntil(`${buttonFor(titles[4], false)} && document.querySelectorAll('.event-card').length >= 5`, 'back to discovery');
        assert.equal(await evaluate(`${buttonFor(titles[4], false)}?.getAttribute('aria-pressed')`), 'false', 'dashboard removal is reflected in discovery');

        await navigate(`/events/${ids[5]}`);
        await waitUntil(`document.body.innerText.includes('Request a place')`, 'real booking request action');
        await waitUntil(`Array.from(document.querySelectorAll('button')).some((button) => button.textContent.trim() === 'Save event' && !button.disabled)`, 'event detail wishlist action');
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Save event')?.click(); true`);
        await waitUntil(`document.querySelector('.eventora-toast--success')?.textContent.includes('Event saved to your wishlist')`, 'wishlist success toast does not reuse booking status');
        assert.equal(await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Request a place'))?.disabled`), false, 'wishlist success leaves the booking action available');
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Request a place'))?.click(); true`);
        await waitUntil(`document.body.innerText.includes('verification code was sent')`, 'real account OTP step uses informational toast');
        await evaluate(`(() => { const input = document.querySelector('#booking-otp'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '123456'); input.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await waitUntil(`Array.from(document.querySelectorAll('button')).some((button) => button.textContent.includes('Verify & request place') && !button.disabled)`, 'OTP input accepted');
        failingBookingIds.add(ids[5]);
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Verify & request place'))?.click(); true`);
        await waitUntil(`document.querySelector('.eventora-toast--error') && Array.from(document.querySelectorAll('button')).some((button) => button.textContent.includes('Verify & request place') && !button.disabled)`, 'booking failure restores the same event action');
        await evaluate(`document.querySelector('.eventora-toast--error .eventora-toast__dismiss')?.click()`);
        await evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Verify & request place'))?.click(); true`);
        await waitUntil(`document.body.innerText.includes('Pending organizer approval')`, 'booking state comes from returned pending record');
        await navigate(`/events/${ids[5]}`);
        await waitUntil(`document.body.innerText.includes('Pending organizer approval')`, 'booking state survives refresh from authoritative records');
        await evaluate(`document.querySelector('a[href="/events/${ids[0]}"]')?.click(); true`);
        await waitUntil(`document.querySelector('h1')?.textContent === ${JSON.stringify(events[0].title)}`, 'next real event');
        assert.ok(await evaluate(`document.body.innerText.includes('Request a place')`), 'a request for one event does not change the next event button');

        console.log('PASS: five-card wishlist isolation, concurrent and failed requests, booking state by event, dashboard synchronization, toast visibility/dismissal/timeout, all themes, and mobile overflow.');
    } finally {
        for (const task of requestPauses) await task.catch(() => {});
        if (targetId && devtools) await devtools.send('Target.closeTarget', { targetId }).catch(() => {});
        devtools?.close();
        viteProcess?.kill();
    }
}

main().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
