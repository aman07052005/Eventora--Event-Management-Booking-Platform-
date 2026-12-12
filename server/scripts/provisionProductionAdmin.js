const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const { StringDecoder } = require('node:string_decoder');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { getEmailConfigurationIssues, preflightBrevoAuthentication } = require('../utils/email');
const { sendOneTimeCode, consumeOneTimeCode } = require('../utils/otpService');
const {
    ADMIN_CONFIRMATION,
    assertOwnerAccountCanBeCreated,
    createOwnerAdmin,
    normalizeOwnerEmail,
    parseApprovedAtlasTarget,
    requireConfirmation,
    validateOwnerProfile,
    verifyOwnerEmail
} = require('../utils/ownerAdminProvisioning');

const cloudEnvPath = path.join(__dirname, '..', '.env.cloud-seed');
const SECRET_BEGIN = '__EVENTORA_SECRET_BEGIN__';
const SECRET_END = '__EVENTORA_SECRET_END__';
const POWERSHELL_SECURE_READ = [
    "$ErrorActionPreference = 'Stop'",
    '$secure = $null',
    '$pointer = [IntPtr]::Zero',
    'try {',
    '  $secure = Read-Host -AsSecureString',
    '  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)',
    '  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)',
    '  $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($plain))',
    `  [Console]::Out.Write("\`n${SECRET_BEGIN}" + $encoded + "${SECRET_END}\`n")`,
    '} finally {',
    '  if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }',
    '  if ($null -ne $secure) { $secure.Dispose() }',
    '}'
].join('\n');
const POWERSHELL_CLIPBOARD_READ = [
    "$ErrorActionPreference = 'Stop'",
    "$confirmation = Read-Host -Prompt 'Type READ COPIED BREVO KEY to continue'",
    "if ($confirmation -cne 'READ COPIED BREVO KEY') { exit 3 }",
    "$plain = [string](Get-Clipboard -Raw)",
    '$plain = $plain.TrimEnd([char[]]"`r`n")',
    'if ([string]::IsNullOrWhiteSpace($plain)) { exit 4 }',
    '$encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($plain))',
    ` [Console]::Out.Write("\`n${SECRET_BEGIN}" + $encoded + "${SECRET_END}\`n")`
].join('\n');

function readCloudSeedUri() {
    let values;
    try {
        values = dotenv.parse(fs.readFileSync(cloudEnvPath));
    } catch {
        throw new Error('Could not read server/.env.cloud-seed. No account was created.');
    }
    if (!values.MONGO_URI) throw new Error('Set MONGO_URI in server/.env.cloud-seed before running this command.');
    return values.MONGO_URI;
}

function validateBrevoApiKey(apiKey) {
    if (typeof apiKey !== 'string' || apiKey.length === 0) throw new Error('A Brevo API key is required.');
    if (apiKey !== apiKey.trim() || /[\r\n\x00]/.test(apiKey)) throw new Error('The captured Brevo API key contains leading, trailing, or line-break whitespace. Paste only the API key without surrounding whitespace.');
    return apiKey;
}

function configureProvisioningEmail({ sender, apiKey }) {
    const capturedKey = validateBrevoApiKey(apiKey);
    process.env.NODE_ENV = 'production';
    process.env.EMAIL_PROVIDER = 'brevo';
    process.env.EMAIL_FROM_VERIFIED = 'true';
    process.env.EMAIL_FROM = String(sender || '').trim();
    process.env.EMAIL_FROM_NAME = 'Eventora';
    process.env.BREVO_API_KEY = capturedKey;
    return process.env.BREVO_API_KEY;
}

function runWindowsSecretReader(prompt, command, { spawnProcess = spawn, platform = process.platform, promptOutput = process.stdout } = {}) {
    if (platform !== 'win32') return Promise.reject(new Error('Windows secure input is available only on Windows.'));
    return new Promise((resolve, reject) => {
        const childEnv = { ...process.env };
        for (const name of Object.keys(childEnv)) {
            if (/(?:SECRET|TOKEN|PASSWORD|PASS|API[_-]?KEY|MONGO_URI|DATABASE_URL|CONNECTION_STRING)/i.test(name)) delete childEnv[name];
        }

        let child;
        let settled = false;
        const chunks = [];
        let outputSize = 0;
        const fail = (message) => {
            if (settled) return;
            settled = true;
            for (const chunk of chunks) chunk.fill(0);
            reject(new Error(message));
        };
        try {
            child = spawnProcess('powershell.exe', ['-NoLogo', '-NoProfile', '-Command', command], {
                env: childEnv,
                stdio: ['inherit', 'pipe', 'pipe'],
                windowsHide: false
            });
        } catch {
            fail('Windows PowerShell secure input could not start. No secret was captured.');
            return;
        }
        if (!child?.stdout || typeof child.on !== 'function') {
            fail('Windows PowerShell secure input is unavailable. No secret was captured.');
            return;
        }
        if (promptOutput?.isTTY && typeof promptOutput.write === 'function') promptOutput.write(`${String(prompt).replace(/[\r\n\x00]/g, ' ')}\r\n`);
        child.stderr?.resume?.();
        child.stdout.on('data', (chunk) => {
            outputSize += chunk.length;
            if (outputSize > 8192) {
                child.kill?.();
                fail('Windows PowerShell secure input returned an invalid response. No secret was captured.');
                return;
            }
            chunks.push(Buffer.from(chunk));
        });
        child.on('error', () => fail('Windows PowerShell secure input could not start. No secret was captured.'));
        child.on('close', (code) => {
            if (settled) return;
            if (code !== 0) {
                fail('Windows PowerShell secure input was cancelled or failed. No secret was captured.');
                return;
            }
            const combined = Buffer.concat(chunks);
            const output = combined.toString('ascii');
            combined.fill(0);
            for (const chunk of chunks) chunk.fill(0);
            const start = output.lastIndexOf(SECRET_BEGIN);
            const end = start < 0 ? -1 : output.indexOf(SECRET_END, start + SECRET_BEGIN.length);
            if (start < 0 || end < 0) {
                settled = true;
                reject(new Error('Windows PowerShell secure input returned an invalid response. No secret was captured.'));
                return;
            }
            const encoded = output.slice(start + SECRET_BEGIN.length, end);
            try {
                const secret = Buffer.from(encoded, 'base64').toString('utf8');
                settled = true;
                resolve(secret);
            } catch {
                settled = true;
                reject(new Error('Windows PowerShell secure input returned an invalid response. No secret was captured.'));
            }
        });
    });
}

function readWindowsSecureInput(prompt, options = {}) {
    return runWindowsSecretReader(prompt, POWERSHELL_SECURE_READ, options);
}

function readWindowsClipboardSecret(prompt = 'Copy only the Brevo API key to the clipboard. PowerShell will ask you to type READ COPIED BREVO KEY.', options = {}) {
    return runWindowsSecretReader(prompt, POWERSHELL_CLIPBOARD_READ, options);
}

function readBrevoApiKeyInput({ platform = process.platform, spawnProcess = spawn, promptOutput = process.stdout } = {}) {
    if (platform === 'win32') {
        return readWindowsClipboardSecret('Copy only the Brevo API key to the clipboard. PowerShell will ask you to type READ COPIED BREVO KEY.', { platform, spawnProcess, promptOutput });
    }
    return readTerminalLine('Brevo API key (hidden): ', { hidden: true, platform, spawnProcess });
}

function readTerminalLine(prompt, { hidden = false, platform = process.platform, spawnProcess = spawn, terminal = process } = {}) {
    const { stdin, stdout } = terminal;
    if (!stdin.isTTY || !stdout.isTTY) {
        return Promise.reject(new Error('Run this one-time command in an interactive PowerShell terminal.'));
    }
    // Windows Terminal can wrap clipboard text in bracketed-paste CSI markers;
    // the former raw-mode byte reader treated the marker payload as secret text.
    if (hidden && platform === 'win32') return readWindowsSecureInput(prompt, { spawnProcess, platform, promptOutput: stdout });
    if (!hidden) {
        const terminalReader = readline.createInterface({ input: stdin, output: stdout, terminal: true });
        return new Promise((resolve, reject) => {
            terminalReader.question(prompt, (answer) => {
                terminalReader.close();
                resolve(answer);
            });
            terminalReader.on('error', (error) => {
                terminalReader.close();
                reject(error);
            });
        });
    }
    if (typeof stdin.setRawMode !== 'function') return Promise.reject(new Error('Hidden terminal input is unavailable.'));

    return new Promise((resolve, reject) => {
        const wasRaw = Boolean(stdin.isRaw);
        const wasPaused = stdin.isPaused();
        const decoder = new StringDecoder('utf8');
        let value = '';
        let skippingEscape = false;
        let finished = false;

        const finish = (error) => {
            if (finished) return;
            finished = true;
            stdin.removeListener('data', onData);
            stdin.setRawMode(wasRaw);
            if (wasPaused) stdin.pause();
            stdout.write('\r\n');
            if (error) reject(error);
            else resolve(value);
        };

        const onData = (chunk) => {
            for (const byte of chunk) {
                if (skippingEscape) {
                    if (byte >= 0x40 && byte <= 0x7e) skippingEscape = false;
                    continue;
                }
                if (byte === 0x1b) { skippingEscape = true; continue; }
                if (byte === 0x03) { finish(new Error('Provisioning cancelled.')); return; }
                if (byte === 0x0d || byte === 0x0a) { finish(); return; }
                if (byte === 0x08 || byte === 0x7f) {
                    value = Array.from(value).slice(0, -1).join('');
                    if (!hidden) stdout.write('\b \b');
                    continue;
                }
                if (byte < 0x20) continue;
                const character = decoder.write(Buffer.from([byte]));
                if (character) {
                    value += character;
                    if (!hidden) stdout.write(character);
                }
            }
        };

        stdout.write(prompt);
        stdin.setRawMode(true);
        stdin.resume();
        stdin.on('data', onData);
    });
}

async function main() {
    const mongoUri = readCloudSeedUri();
    const target = parseApprovedAtlasTarget(mongoUri);

    console.log(`This one-time command can create one verified production administrator in Atlas database eventora_demo.`);
    console.log(`Atlas host: ${target.hostname}`);
    requireConfirmation(await readTerminalLine('Type the exact Atlas host shown above: '), target.hostname, 'Atlas host confirmation failed. No data was changed.');
    requireConfirmation(await readTerminalLine('Type eventora_demo to confirm the database: '), 'eventora_demo', 'Database confirmation failed. No data was changed.');

    const sender = await readTerminalLine('Verified Brevo sender email: ');
    const senderConfirmation = await readTerminalLine('Type CONFIRM VERIFIED BREVO SENDER: ');
    requireConfirmation(senderConfirmation, 'CONFIRM VERIFIED BREVO SENDER', 'Verified sender confirmation failed. No email was sent.');
    const brevoApiKey = await readBrevoApiKeyInput();
    const configuredApiKey = configureProvisioningEmail({ sender, apiKey: brevoApiKey });
    const emailConfigurationIssues = getEmailConfigurationIssues();
    if (emailConfigurationIssues.length) throw new Error(`Brevo configuration error: ${emailConfigurationIssues.join('; ')}. No email was sent and no administrator account was created.`);
    try {
        const preflight = await preflightBrevoAuthentication(configuredApiKey);
        console.log(`Brevo API authentication preflight succeeded (HTTP ${preflight.status}).`);
    } catch (error) {
        const diagnostic = typeof error?.safeDiagnostic === 'string' ? error.safeDiagnostic : 'No safe provider diagnostic was available.';
        throw new Error(`Brevo API authentication preflight failed. No email was sent and no administrator account was created.\nBrevo diagnostic: ${diagnostic}`);
    }

    const email = normalizeOwnerEmail(await readTerminalLine('Owner email address: '));
    const emailConfirmation = normalizeOwnerEmail(await readTerminalLine('Confirm owner email address: '));
    requireConfirmation(emailConfirmation, email, 'Owner email confirmation failed. No data was changed.');
    const name = await readTerminalLine('Administrator display name: ');
    const password = await readTerminalLine('New administrator password (hidden, 12-72 UTF-8 bytes): ', { hidden: true });
    const passwordConfirmation = await readTerminalLine('Confirm administrator password (hidden): ', { hidden: true });
    const profile = validateOwnerProfile({ name, password, passwordConfirmation });

    try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10_000, maxPoolSize: 2 });
    } catch {
        throw new Error('Could not connect to the confirmed Atlas target. Check the URI and Atlas network allowlist.');
    }
    if (mongoose.connection.db.databaseName !== 'eventora_demo') throw new Error('Connected database identity did not match eventora_demo. No account was created.');

    await assertOwnerAccountCanBeCreated(User, email);
    requireConfirmation(await readTerminalLine('Type SEND OWNER VERIFICATION CODE to send one OTP email: '), 'SEND OWNER VERIFICATION CODE', 'OTP email was not authorized. No account was created.');
    await verifyOwnerEmail({
        email,
        sendCode: sendOneTimeCode,
        consumeCode: consumeOneTimeCode,
        readCode: (attempt) => readTerminalLine(`Enter the six-digit OTP from the owner inbox (attempt ${attempt} of 5, hidden): `, { hidden: true })
    });

    const confirmation = await readTerminalLine(`Type ${ADMIN_CONFIRMATION} to grant administrator privileges: `);
    await createOwnerAdmin({
        User,
        bcrypt,
        email,
        name: profile.name,
        password,
        emailVerified: true,
        confirmation
    });
    console.log('Provisioned one email-verified production administrator in eventora_demo. Existing users, events, bookings, and tickets were not modified.');
}

if (require.main === module) {
    main().catch(async (error) => {
        console.error(`Production administrator provisioning stopped safely: ${error.message || 'No account was created.'}`);
        if (mongoose.connection.readyState) await mongoose.disconnect().catch(() => {});
        process.exitCode = 1;
    }).finally(async () => {
        delete process.env.BREVO_API_KEY;
        if (mongoose.connection.readyState) await mongoose.disconnect().catch(() => {});
    });
}

module.exports = {
    main,
    readTerminalLine,
    readWindowsSecureInput,
    readWindowsClipboardSecret,
    readBrevoApiKeyInput,
    validateBrevoApiKey,
    configureProvisioningEmail,
    POWERSHELL_SECURE_READ,
    POWERSHELL_CLIPBOARD_READ
};
