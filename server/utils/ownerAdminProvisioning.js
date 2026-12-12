const OTP_ACTION = 'account_verification';
const ADMIN_CONFIRMATION = 'CREATE EVENTORA ADMIN';

function parseApprovedAtlasTarget(mongoUri) {
    let uri;
    try {
        uri = new URL(mongoUri || '');
    } catch {
        throw new Error('MONGO_URI must be a credentialed Atlas URI for eventora_demo.');
    }

    const database = decodeDatabaseName(uri.pathname);
    if (uri.protocol !== 'mongodb+srv:' || !uri.hostname.toLowerCase().endsWith('.mongodb.net') || !uri.username || !uri.password || database !== 'eventora_demo') {
        throw new Error('MONGO_URI must target the credentialed Atlas eventora_demo database.');
    }

    return { hostname: uri.hostname.toLowerCase(), database };
}

function decodeDatabaseName(pathname) {
    try {
        return decodeURIComponent(pathname.replace(/^\//, '').split('/')[0] || '');
    } catch {
        return '';
    }
}

function normalizeOwnerEmail(value) {
    const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) throw new Error('Enter a valid owner email address.');
    const domain = email.split('@')[1];
    if (domain === 'example.test' || domain.endsWith('.local') || domain === 'eventora.demo') {
        throw new Error('Synthetic, local, and demo email addresses cannot own a production administrator account.');
    }
    return email;
}

function validateOwnerProfile({ name, password, passwordConfirmation }) {
    const safeName = typeof name === 'string' ? name.trim() : '';
    if (safeName.length < 2 || safeName.length > 80) throw new Error('Owner name must contain 2 to 80 characters.');
    if (typeof password !== 'string' || typeof passwordConfirmation !== 'string' || password !== passwordConfirmation) throw new Error('The passwords do not match.');
    const passwordBytes = Buffer.byteLength(password, 'utf8');
    if (passwordBytes < 12 || passwordBytes > 72) throw new Error('Use an administrator password between 12 and 72 UTF-8 bytes.');
    return { name: safeName };
}

function requireConfirmation(value, expected, message) {
    if (typeof value !== 'string' || value.trim() !== expected) throw new Error(message);
}

async function verifyOwnerEmail({ email, sendCode, readCode, consumeCode, maxAttempts = 5 }) {
    if (typeof sendCode !== 'function' || typeof readCode !== 'function' || typeof consumeCode !== 'function') throw new Error('Owner email verification is unavailable.');
    let result;
    try {
        result = await sendCode(email, OTP_ACTION);
    } catch (providerError) {
        const diagnostic = typeof providerError?.safeDiagnostic === 'string' ? providerError.safeDiagnostic : '';
        const detail = diagnostic ? `\nBrevo diagnostic: ${diagnostic}` : '';
        throw new Error(`Could not send the owner verification email. No administrator account was created.${detail}`);
    }
    if (result?.retryAfter > 0) throw new Error(`Wait ${result.retryAfter} seconds before requesting another owner verification code.`);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const code = String(await readCode(attempt)).trim();
        if (!/^\d{6}$/.test(code)) continue;
        let accepted;
        try {
            accepted = await consumeCode(email, code, OTP_ACTION);
        } catch {
            throw new Error('Could not verify the owner email code. No administrator account was created.');
        }
        if (accepted) return true;
    }
    throw new Error('Owner email verification failed or expired. No administrator account was created.');
}

async function assertOwnerAccountCanBeCreated(User, email) {
    let existingEmail;
    let ownerAdmin;
    try {
        existingEmail = await User.exists({ email });
        ownerAdmin = await User.exists({
            role: 'admin',
            isDemo: { $ne: true },
            isLocalTest: { $ne: true },
            demoId: { $exists: false }
        });
    } catch {
        throw new Error('Could not safely inspect the owner account state. No account was created.');
    }
    if (existingEmail) throw new Error('An account already exists for this email. Existing users are never promoted by this command.');
    if (ownerAdmin) throw new Error('A production owner administrator already exists. This one-time command will not create another.');
}

async function createOwnerAdmin({ User, bcrypt, email, name, password, emailVerified, confirmation }) {
    if (emailVerified !== true) throw new Error('Verify the owner email before granting administrator access.');
    requireConfirmation(confirmation, ADMIN_CONFIRMATION, 'Administrator creation was not explicitly confirmed.');
    await assertOwnerAccountCanBeCreated(User, email);

    let passwordHash;
    try {
        passwordHash = await bcrypt.hash(password, 12);
    } catch {
        throw new Error('Could not securely hash the administrator password. No account was created.');
    }
    try {
        return await User.create({
            name,
            email,
            password: passwordHash,
            role: 'admin',
            isVerified: true,
            isDemo: false,
            isLocalTest: false
        });
    } catch (error) {
        if (error?.code === 11000) throw new Error('The owner account could not be created because the email is already registered.');
        throw new Error('The owner administrator account could not be created.');
    }
}

module.exports = {
    ADMIN_CONFIRMATION,
    OTP_ACTION,
    assertOwnerAccountCanBeCreated,
    createOwnerAdmin,
    normalizeOwnerEmail,
    parseApprovedAtlasTarget,
    requireConfirmation,
    validateOwnerProfile,
    verifyOwnerEmail
};
