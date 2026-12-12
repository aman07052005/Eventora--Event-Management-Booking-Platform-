const nodemailer = require('nodemailer');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const validAddress = (value) => typeof value === 'string' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);

function getEmailConfigurationIssues(env = process.env) {
    const issues = [];
    if (env.NODE_ENV !== 'production') issues.push('NODE_ENV must be production');
    if (env.EMAIL_PROVIDER !== 'brevo') issues.push('EMAIL_PROVIDER must be brevo');
    if (env.EMAIL_FROM_VERIFIED !== 'true') issues.push('EMAIL_FROM_VERIFIED must confirm a verified Brevo sender');
    if (!validAddress(env.EMAIL_FROM)) issues.push('EMAIL_FROM is missing or is not a valid sender email address');
    if (typeof env.BREVO_API_KEY !== 'string' || !env.BREVO_API_KEY.trim()) issues.push('BREVO_API_KEY is missing');
    else if (env.BREVO_API_KEY !== env.BREVO_API_KEY.trim() || /[\r\n\x00]/.test(env.BREVO_API_KEY)) issues.push('BREVO_API_KEY contains leading, trailing, or line-break whitespace');
    return issues;
}

function isEmailReady(env = process.env) {
    if (env.NODE_ENV === 'development' && env.MAIL_TRANSPORT === 'file') return true;
    return getEmailConfigurationIssues(env).length === 0;
}

function redactDiagnosticText(value, sensitiveValues = []) {
    let text = String(value ?? '').replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ').trim();
    for (const secret of [...sensitiveValues, process.env.BREVO_API_KEY]) {
        if (typeof secret === 'string' && secret.length > 0) text = text.split(secret).join('[redacted]');
    }
    return text
        .replace(/\b(?:api-key|x-api-key)\s*[:=]\s*[^\s,;]+/gi, '[redacted API key field]')
        .replace(/\bauthorization\s*[:=]\s*(?:bearer\s+)?[^\s,;]+/gi, '[redacted authorization field]')
        .replace(/\bbearer\s+[^\s,;]+/gi, '[redacted authorization token]')
        .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[redacted database connection string]')
        .replace(/(?:password|passwd|pwd)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi, '[redacted password field]')
        .replace(/\b[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}\b/g, '[redacted email]')
        .replace(/\b\d{6}\b/g, '[redacted code]')
        .slice(0, 240);
}

function safeProviderCode(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(value)) return undefined;
    return value;
}

function formatEmailDiagnostic(diagnostic) {
    if (Array.isArray(diagnostic?.configurationIssues) && diagnostic.configurationIssues.length) {
        return `Configuration: ${diagnostic.configurationIssues.join('; ')}`;
    }
    if (Number.isInteger(diagnostic?.httpStatus)) {
        const details = [`Brevo HTTP status ${diagnostic.httpStatus}`];
        if (diagnostic.apiErrorCode) details.push(`API error code ${diagnostic.apiErrorCode}`);
        if (diagnostic.providerMessage) details.push(`provider message: ${diagnostic.providerMessage}`);
        return details.join('; ');
    }
    if (diagnostic?.networkError) {
        const details = [`Network/connection error ${diagnostic.networkCode || diagnostic.networkError}`];
        if (diagnostic.networkMessage) details.push(diagnostic.networkMessage);
        return details.join('; ');
    }
    return 'Email provider returned an unclassified delivery error.';
}

function emailFailure(message, diagnostic) {
    const error = new Error(message);
    error.name = 'EmailDeliveryError';
    error.safeDiagnostic = formatEmailDiagnostic(diagnostic);
    return error;
}

async function sendMail({ to, subject, html, sensitiveValues = [] }) {
    if (!validAddress(to)) throw emailFailure('Email recipient is invalid.', { configurationIssues: ['OTP recipient email address is invalid'] });
    if (process.env.NODE_ENV === 'development' && process.env.MAIL_TRANSPORT === 'file') {
        const localMailer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
        const result = await localMailer.sendMail({ from: process.env.LOCAL_TEST_EMAIL_FROM || 'Eventora Local <eventora@localhost>', to, subject, html });
        const spool = path.join(__dirname, '..', '.local-mail');
        fs.mkdirSync(spool, { recursive: true });
        fs.writeFileSync(path.join(spool, `${Date.now()}-${crypto.randomUUID()}.eml`), result.message, { mode: 0o600 });
        return;
    }
    const configurationIssues = getEmailConfigurationIssues();
    if (configurationIssues.length) throw emailFailure('Production email configuration is incomplete.', { configurationIssues });
    let response;
    try {
        response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST', signal: AbortSignal.timeout(10_000),
            headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ sender: { name: process.env.EMAIL_FROM_NAME || 'Eventora', email: process.env.EMAIL_FROM }, to: [{ email: to }], subject, htmlContent: html })
        });
    } catch (error) {
        const networkError = error?.cause?.code || error?.code || error?.name || 'unknown';
        const networkMessage = redactDiagnosticText(error?.cause?.message || error?.message || 'Request failed.', [...sensitiveValues, to]);
        throw emailFailure('Email provider request failed.', {
            networkError: safeProviderCode(String(error?.name || 'NetworkError')) || 'NetworkError',
            networkCode: safeProviderCode(String(networkError)),
            networkMessage
        });
    }
    if (!response.ok) {
        let body;
        try {
            body = await response.json();
        } catch {
            body = null;
        }
        const rawMessage = typeof body?.message === 'string' ? body.message : typeof body?.error_description === 'string' ? body.error_description : '';
        const providerMessage = rawMessage ? redactDiagnosticText(rawMessage, [...sensitiveValues, to]) : 'Provider did not return a safe JSON error message.';
        throw emailFailure('Email provider rejected the request.', {
            httpStatus: response.status,
            apiErrorCode: safeProviderCode(body?.code || body?.error),
            providerMessage
        });
    }
}

async function preflightBrevoAuthentication(apiKey = process.env.BREVO_API_KEY) {
    if (typeof apiKey !== 'string' || !apiKey.trim()) {
        throw emailFailure('Brevo API authentication preflight could not run.', { configurationIssues: ['BREVO_API_KEY is missing'] });
    }
    if (apiKey !== apiKey.trim() || /[\r\n\x00]/.test(apiKey)) {
        throw emailFailure('Brevo API authentication preflight could not run.', { configurationIssues: ['BREVO_API_KEY contains leading, trailing, or line-break whitespace'] });
    }

    let response;
    try {
        response = await fetch('https://api.brevo.com/v3/smtp/templates?limit=1', {
            method: 'GET', signal: AbortSignal.timeout(10_000),
            headers: { 'api-key': apiKey, accept: 'application/json' }
        });
    } catch (error) {
        const networkError = error?.cause?.code || error?.code || error?.name || 'unknown';
        const networkMessage = redactDiagnosticText(error?.cause?.message || error?.message || 'Request failed.');
        throw emailFailure('Brevo API authentication preflight failed.', {
            networkError: safeProviderCode(String(error?.name || 'NetworkError')) || 'NetworkError',
            networkCode: safeProviderCode(String(networkError)),
            networkMessage
        });
    }

    if (!response.ok) {
        let body;
        try {
            body = await response.json();
        } catch {
            body = null;
        }
        const rawMessage = typeof body?.message === 'string' ? body.message : typeof body?.error_description === 'string' ? body.error_description : '';
        throw emailFailure('Brevo API authentication preflight failed.', {
            httpStatus: response.status,
            apiErrorCode: safeProviderCode(body?.code || body?.error),
            providerMessage: rawMessage ? redactDiagnosticText(rawMessage, [apiKey]) : 'Provider did not return a safe JSON error message.'
        });
    }
    return { status: response.status };
}

async function sendBookingEmail(userEmail, userName, eventTitle) {
    if (userEmail.endsWith('@example.test') || !isEmailReady()) return false;
    try {
        await sendMail({ to: userEmail, subject: `Booking Confirmed: ${eventTitle}`, html: `<h2>Hi ${escapeHTML(userName)}!</h2><p>Your booking request for <strong>${escapeHTML(eventTitle)}</strong> has been confirmed by the organizer.</p><p>Eventora does not process payments.</p>` });
        return true;
    } catch {
        console.error('Booking confirmation email could not be delivered.');
        return false;
    }
}

async function sendOTPEmail(userEmail, otp, type) {
    if (userEmail.endsWith('@example.test')) return false;
    const title = type === 'account_verification' ? 'Verify your Eventora account' : 'Eventora booking verification';
    const message = type === 'account_verification' ? 'Use this code to verify your new Eventora account.' : 'Use this code to verify and confirm your event booking.';
    const html = `<div style="font-family:Arial,sans-serif;text-align:center;padding:20px"><h2>${title}</h2><p>${message}</p><div style="margin:20px auto;padding:15px;font-size:24px;font-weight:bold;background:#f4f4f4;letter-spacing:5px">${escapeHTML(otp)}</div><p>This code expires in five minutes. If you did not request it, ignore this email.</p></div>`;
    await sendMail({ to: userEmail, subject: title, html, sensitiveValues: [otp] });
    return true;
}

module.exports = { sendBookingEmail, sendOTPEmail, isEmailReady, getEmailConfigurationIssues, preflightBrevoAuthentication, redactDiagnosticText };
