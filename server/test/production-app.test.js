const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { loadConfig } = require('../config');
const { createApp } = require('../app');

test('production app serves the SPA, SVG and WebP photos, hardens responses, and keeps unknown API routes JSON', async () => {
    const config = loadConfig({ NODE_ENV: 'production', PORT: '10000', MONGO_URI: 'mongodb://app:secret@127.0.0.1:27019/eventora_demo?authSource=admin', JWT_SECRET: 'x'.repeat(48), APP_ORIGIN: 'http://localhost:8088' });
    const server = http.createServer(createApp(config));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    try {
        const [spa, image, eventPhoto, cityPhoto, unknownApi, health, registration] = await Promise.all([
            fetch(`${origin}/events/example-id`),
            fetch(`${origin}/images/events/eventora-demo-01-01.svg`),
            fetch(`${origin}/images/events/eventora-demo-01-01.webp`),
            fetch(`${origin}/images/cities/mumbai.webp`),
            fetch(`${origin}/api/not-a-route`),
            fetch(`${origin}/api/health`),
            fetch(`${origin}/api/auth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Demo', email: 'demo@example.test', password: 'not-a-real-password' }) })
        ]);
        assert.equal(spa.status, 200);
        assert.match(spa.headers.get('content-type'), /text\/html/);
        assert.equal(image.status, 200);
        assert.match(image.headers.get('content-type'), /image\/svg\+xml/);
        assert.match(image.headers.get('cache-control'), /max-age=0/);
        assert.match(image.headers.get('cache-control'), /must-revalidate/);
        assert.equal(eventPhoto.status, 200);
        assert.match(eventPhoto.headers.get('content-type'), /image\/webp/);
        assert.match(eventPhoto.headers.get('cache-control'), /must-revalidate/);
        assert.equal(cityPhoto.status, 200);
        assert.match(cityPhoto.headers.get('content-type'), /image\/webp/);
        assert.match(cityPhoto.headers.get('cache-control'), /must-revalidate/);
        assert.equal(unknownApi.status, 404);
        assert.match(unknownApi.headers.get('content-type'), /application\/json/);
        assert.equal((await unknownApi.json()).message, 'API route not found');
        assert.equal(health.status, 503, 'readiness fails while the Mongo connection is unavailable');
        assert.equal(registration.status, 503, 'registration stays disabled until production email is verified');
        assert.match((await registration.json()).message, /verified email sender/);
        assert.equal(health.headers.get('x-powered-by'), null);
        assert.match(health.headers.get('content-security-policy'), /default-src 'self'/);
        const blockedCors = await fetch(`${origin}/api/health`, { headers: { Origin: 'https://attacker.example' } });
        assert.equal(blockedCors.headers.get('access-control-allow-origin'), null);
        const disabledDemoConfig = { ...config, demoEnabled: false };
        const disabledDemoServer = http.createServer(createApp(disabledDemoConfig));
        await new Promise((resolve) => disabledDemoServer.listen(0, '127.0.0.1', resolve));
        try {
            const demo = await fetch(`http://127.0.0.1:${disabledDemoServer.address().port}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: 'user' }) });
            assert.equal(demo.status, 503);
            assert.equal((await demo.json()).message, 'Interactive demos are temporarily unavailable.');
        } finally { await new Promise((resolve) => disabledDemoServer.close(resolve)); }
    } finally { await new Promise((resolve) => server.close(resolve)); }
});
