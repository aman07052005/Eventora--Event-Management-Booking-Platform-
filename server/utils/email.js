const nodemailer = require('nodemailer');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const validAddress = (value) => typeof value === 'string' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);

function isEmailReady(env = process.env) {
    if (env.NODE_ENV === 'development' && env.MAIL_TRANSPORT === 'file') return true;
    return env.NODE_ENV === 'production' && env.EMAIL_PROVIDER === 'brevo' && env.EMAIL_FROM_VERIFIED === 'true' && validAddress(env.EMAIL_FROM) && Boolean(env.BREVO_API_KEY);
}

async function sendMail({ to, subject, html }) {
    if (!validAddress(to)) throw new Error('Email recipient is invalid.');
    if (process.env.NODE_ENV === 'development' && process.env.MAIL_TRANSPORT === 'file') {
        const localMailer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
        const result = await localMailer.sendMail({ from: process.env.LOCAL_TEST_EMAIL_FROM || 'Eventora Local <eventora@localhost>', to, subject, html });
        const spool = path.join(__dirname, '..', '.local-mail');
        fs.mkdirSync(spool, { recursive: true });
        fs.writeFileSync(path.join(spool, `${Date.now()}-${crypto.randomUUID()}.eml`), result.message, { mode: 0o600 });
        return;
    }
    if (!isEmailReady()) throw new Error('Production email is not configured with a verified sender.');
    let response;
    try {
        response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST', signal: AbortSignal.timeout(10_000),
            headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ sender: { name: process.env.EMAIL_FROM_NAME || 'Eventora', email: process.env.EMAIL_FROM }, to: [{ email: to }], subject, htmlContent: html })
        });
    } catch {
        throw new Error('Email provider request failed.');
    }
    if (!response.ok) throw new Error('Email provider rejected the request.');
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
    await sendMail({ to: userEmail, subject: title, html });
    return true;
}

module.exports = { sendBookingEmail, sendOTPEmail, isEmailReady };
