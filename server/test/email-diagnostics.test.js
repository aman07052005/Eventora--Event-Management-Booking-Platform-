const assert = require('node:assert/strict');
const test = require('node:test');
const { preflightBrevoAuthentication, sendOTPEmail } = require('../utils/email');
const { verifyOwnerEmail } = require('../utils/ownerAdminProvisioning');

const envKeys = ['NODE_ENV', 'EMAIL_PROVIDER', 'EMAIL_FROM_VERIFIED', 'EMAIL_FROM', 'EMAIL_FROM_NAME', 'BREVO_API_KEY'];

function setProductionEmailEnv() {
    const previous = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
    process.env.NODE_ENV = 'production';
    process.env.EMAIL_PROVIDER = 'brevo';
    process.env.EMAIL_FROM_VERIFIED = 'true';
    process.env.EMAIL_FROM = 'tickets@eventora.example';
    process.env.EMAIL_FROM_NAME = 'Eventora';
    process.env.BREVO_API_KEY = 'brevo-test-key-secret';
    return () => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    };
}

test('Brevo OTP delivery uses the transactional email API and returns safe provider diagnostics', async () => {
    const restoreEnv = setProductionEmailEnv();
    const originalFetch = globalThis.fetch;
    const calls = [];
    try {
        globalThis.fetch = async (url, options) => {
            calls.push({ url, options });
            return new Response('', { status: url.includes('/templates?') ? 200 : 201 });
        };

        const capturedKey = process.env.BREVO_API_KEY;
        const preflight = await preflightBrevoAuthentication(capturedKey);
        assert.equal(preflight.status, 200);
        assert.equal(await sendOTPEmail('owner@example.net', '123456', 'account_verification'), true);
        const [authenticationRequest, request] = calls;
        assert.equal(authenticationRequest.url, 'https://api.brevo.com/v3/smtp/templates?limit=1');
        assert.equal(authenticationRequest.options.method, 'GET');
        assert.equal(authenticationRequest.options.headers['api-key'], capturedKey);
        assert.equal(request.url, 'https://api.brevo.com/v3/smtp/email');
        assert.equal(request.options.method, 'POST');
        assert.equal(request.options.headers['api-key'], capturedKey);
        assert.equal(request.options.headers.authorization, undefined);
        assert.equal(request.options.headers['content-type'], 'application/json');
        const payload = JSON.parse(request.options.body);
        assert.deepEqual(payload.sender, { name: 'Eventora', email: 'tickets@eventora.example' });
        assert.deepEqual(payload.to, [{ email: 'owner@example.net' }]);
        assert.equal(payload.subject, 'Verify your Eventora account');
        assert.match(payload.htmlContent, /123456/);

        globalThis.fetch = async () => new Response(JSON.stringify({
            code: 'invalid_parameter',
            message: 'Invalid owner@example.net; api-key=brevo-test-key-secret; OTP 123456; password="owner-passphrase"; mongodb+srv://atlas-user:atlas-password@cluster.example.net/eventora_demo; authorization: Bearer jwt-secret'
        }), { status: 400, headers: { 'content-type': 'application/json' } });

        let providerError;
        try {
            await sendOTPEmail('owner@example.net', '123456', 'account_verification');
        } catch (error) {
            providerError = error;
        }
        assert.ok(providerError);
        assert.match(providerError.safeDiagnostic, /Brevo HTTP status 400/);
        assert.match(providerError.safeDiagnostic, /API error code invalid_parameter/);
        assert.match(providerError.safeDiagnostic, /provider message: Invalid/);
        for (const secret of ['brevo-test-key-secret', 'owner@example.net', '123456', 'owner-passphrase', 'atlas-user', 'atlas-password', 'jwt-secret']) {
            assert.equal(providerError.safeDiagnostic.includes(secret), false, `diagnostic leaked ${secret}`);
        }

        await assert.rejects(
            verifyOwnerEmail({
                email: 'owner@example.net',
                sendCode: async () => { throw providerError; },
                readCode: async () => '000000',
                consumeCode: async () => false
            }),
            /Brevo diagnostic: Brevo HTTP status 400; API error code invalid_parameter/
        );

        globalThis.fetch = async () => {
            const cause = Object.assign(new Error('connect ETIMEDOUT authorization: Bearer connection-secret'), { code: 'ETIMEDOUT' });
            throw Object.assign(new TypeError('fetch failed'), { cause });
        };
        let networkError;
        try {
            await sendOTPEmail('owner@example.net', '654321', 'account_verification');
        } catch (error) {
            networkError = error;
        }
        assert.match(networkError.safeDiagnostic, /Network\/connection error/);
        assert.match(networkError.safeDiagnostic, /ETIMEDOUT/);
        assert.equal(networkError.safeDiagnostic.includes('connection-secret'), false);

        globalThis.fetch = async () => new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found' }), {
            status: 401,
            headers: { 'content-type': 'application/json' }
        });
        await assert.rejects(preflightBrevoAuthentication(process.env.BREVO_API_KEY), (error) => {
            assert.match(error.safeDiagnostic, /Brevo HTTP status 401; API error code unauthorized; provider message: Key not found/);
            return true;
        });

        process.env.EMAIL_FROM = 'invalid-sender';
        await assert.rejects(sendOTPEmail('owner@example.net', '111222', 'account_verification'), (error) => {
            assert.match(error.safeDiagnostic, /EMAIL_FROM is missing or is not a valid sender email address/);
            return true;
        });
        delete process.env.BREVO_API_KEY;
        process.env.EMAIL_FROM = 'tickets@eventora.example';
        await assert.rejects(sendOTPEmail('owner@example.net', '333444', 'account_verification'), (error) => {
            assert.match(error.safeDiagnostic, /BREVO_API_KEY is missing/);
            return true;
        });
        assert.equal(calls.length, 2, 'invalid configuration must fail before making another HTTP request');
    } finally {
        globalThis.fetch = originalFetch;
        restoreEnv();
    }
});
