const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const test = require('node:test');
const { preflightBrevoAuthentication, sendOTPEmail } = require('../utils/email');
const {
    configureProvisioningEmail,
    readBrevoApiKeyInput,
    readTerminalLine,
    validateBrevoApiKey
} = require('../scripts/provisionProductionAdmin');

const envKeys = ['NODE_ENV', 'EMAIL_PROVIDER', 'EMAIL_FROM_VERIFIED', 'EMAIL_FROM', 'EMAIL_FROM_NAME', 'BREVO_API_KEY', 'JWT_SECRET', 'MONGO_URI'];

function preserveEnv() {
    const previous = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
    return () => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    };
}

function mockPowerShellSpawn(secret, observed) {
    return (executable, args, options) => {
        observed.executable = executable;
        observed.args = args;
        observed.options = options;
        const child = new EventEmitter();
        child.stdout = new PassThrough();
        child.stderr = new PassThrough();
        child.kill = () => {};
        const encoded = Buffer.from(secret, 'utf8').toString('base64');
        const output = `PowerShell host prompt\r\n__EVENTORA_SECRET_BEGIN__${encoded}__EVENTORA_SECRET_END__\r\n`;
        queueMicrotask(() => child.stdout.end(Buffer.from(output, 'ascii'), () => child.emit('close', 0, null)));
        return child;
    };
}

test('Windows hidden prompts use masked PowerShell input and preserve the captured value exactly', async () => {
    const restoreEnv = preserveEnv();
    process.env.BREVO_API_KEY = 'inherited-stale-key';
    process.env.JWT_SECRET = 'inherited-jwt-secret';
    process.env.MONGO_URI = 'mongodb+srv://private:password@cluster.invalid/eventora_demo';
    const originalSecret = 'xkeysib-CaseSensitive-0123456789';
    const observed = {};
    try {
        const terminal = { stdin: { isTTY: true }, stdout: { isTTY: true } };
        const captured = await readTerminalLine('Brevo API key (hidden): ', {
            hidden: true,
            platform: 'win32',
            terminal,
            spawnProcess: mockPowerShellSpawn(originalSecret, observed)
        });

        assert.equal(captured, originalSecret);
        assert.equal(observed.executable, 'powershell.exe');
        assert.ok(observed.args[3].includes('Read-Host'));
        assert.ok(observed.args[3].includes('-AsSecureString'));
        assert.ok(observed.args[3].includes('ZeroFreeBSTR'));
        assert.equal(observed.options.env.BREVO_API_KEY, undefined);
        assert.equal(observed.options.env.JWT_SECRET, undefined);
        assert.equal(observed.options.env.MONGO_URI, undefined);
        assert.notEqual(observed.options.stdio[0], 'pipe', 'PowerShell reads from the interactive terminal');
        assert.equal(validateBrevoApiKey(captured), originalSecret);
        assert.throws(() => validateBrevoApiKey(` ${originalSecret}`), /whitespace/);
        assert.throws(() => validateBrevoApiKey(`${originalSecret}\r\n`), /whitespace/);
    } finally {
        restoreEnv();
    }
});

test('Windows Brevo key input reads the confirmed clipboard value directly, outside raw terminal paste', async () => {
    const originalSecret = 'xkeysib-Clipboard-Captured-Value';
    const observed = {};
    const captured = await readBrevoApiKeyInput({
        platform: 'win32',
        spawnProcess: mockPowerShellSpawn(originalSecret, observed)
    });

    assert.equal(captured, originalSecret);
    assert.ok(observed.args[3].includes('Get-Clipboard -Raw'));
    assert.ok(observed.args[3].includes('READ COPIED BREVO KEY'));
    assert.ok(observed.args[3].includes('.TrimEnd([char[]]"`r`n")'));
    assert.equal(observed.args[3].includes('-AsSecureString'), false);
    assert.equal(observed.options.env.BREVO_API_KEY, undefined);
});

test('the captured key overrides inherited values and is identical in preflight and OTP delivery', async () => {
    const restoreEnv = preserveEnv();
    const originalFetch = globalThis.fetch;
    try {
        process.env.BREVO_API_KEY = 'inherited-stale-key';
        const capturedKey = 'xkeysib-Explicit-Captured-Key';
        const sharedKey = configureProvisioningEmail({ sender: 'verified@example.org', apiKey: capturedKey });
        assert.equal(sharedKey, capturedKey);
        assert.equal(process.env.BREVO_API_KEY, capturedKey);
        assert.equal(process.env.EMAIL_FROM, 'verified@example.org');
        assert.equal(process.env.EMAIL_PROVIDER, 'brevo');

        const requests = [];
        globalThis.fetch = async (url, options) => {
            requests.push({ url, options });
            return new Response('', { status: url.includes('/templates?') ? 200 : 201 });
        };
        await preflightBrevoAuthentication(sharedKey);
        await sendOTPEmail('owner@example.net', '123456', 'account_verification');
        assert.deepEqual(requests.map(({ options }) => options.headers['api-key']), [capturedKey, capturedKey]);
        assert.equal(requests[0].url, 'https://api.brevo.com/v3/smtp/templates?limit=1');
        assert.equal(requests[1].url, 'https://api.brevo.com/v3/smtp/email');
    } finally {
        globalThis.fetch = originalFetch;
        restoreEnv();
    }
});
