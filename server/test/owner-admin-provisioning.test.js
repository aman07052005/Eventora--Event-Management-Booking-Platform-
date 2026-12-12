const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
    ADMIN_CONFIRMATION,
    createOwnerAdmin,
    normalizeOwnerEmail,
    parseApprovedAtlasTarget,
    validateOwnerProfile,
    verifyOwnerEmail
} = require('../utils/ownerAdminProvisioning');

const atlasUri = 'mongodb+srv://owner:encoded-password@eventora0.example.mongodb.net/eventora_demo?retryWrites=true';

test('production provisioning accepts only credentialed Atlas eventora_demo targets', () => {
    assert.deepEqual(parseApprovedAtlasTarget(atlasUri), { hostname: 'eventora0.example.mongodb.net', database: 'eventora_demo' });
    assert.throws(() => parseApprovedAtlasTarget('mongodb://owner:password@127.0.0.1:27019/eventora_demo'), /credentialed Atlas/);
    assert.throws(() => parseApprovedAtlasTarget('mongodb+srv://owner:password@cluster.example.mongodb.net/other'), /eventora_demo/);
    assert.throws(() => parseApprovedAtlasTarget('mongodb+srv://cluster.example.mongodb.net/eventora_demo'), /credentialed Atlas/);
});

test('owner email and password validation rejects synthetic identities and weak passwords', () => {
    assert.equal(normalizeOwnerEmail('  OWNER@EXAMPLE.COM  '), 'owner@example.com');
    assert.throws(() => normalizeOwnerEmail('attendee@example.test'), /Synthetic/);
    assert.throws(() => normalizeOwnerEmail('local@eventora.local'), /Synthetic/);
    assert.throws(() => validateOwnerProfile({ name: 'Owner', password: 'short', passwordConfirmation: 'short' }), /between 12 and 72/);
    assert.throws(() => validateOwnerProfile({ name: 'Owner', password: 'good-enough-owner-password', passwordConfirmation: 'different-password' }), /do not match/);
    assert.equal(validateOwnerProfile({ name: '  Eventora Owner  ', password: 'a-strong-owner-password', passwordConfirmation: 'a-strong-owner-password' }).name, 'Eventora Owner');
});

test('owner email verification uses account-verification OTP and stops after five attempts', async () => {
    const sent = [];
    const consumed = [];
    let reads = 0;
    const verified = await verifyOwnerEmail({
        email: 'owner@example.com',
        sendCode: async (...args) => { sent.push(args); return { retryAfter: 0 }; },
        readCode: async () => (++reads === 1 ? 'bad-format' : '123456'),
        consumeCode: async (...args) => { consumed.push(args); return args[1] === '123456'; }
    });
    assert.equal(verified, true);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0], ['owner@example.com', 'account_verification']);
    assert.equal(consumed.length, 1, 'malformed codes do not count as a consumed OTP attempt');
    assert.deepEqual(consumed[0], ['owner@example.com', '123456', 'account_verification']);

    await assert.rejects(verifyOwnerEmail({
        email: 'owner@example.com',
        sendCode: async () => ({ retryAfter: 0 }),
        readCode: async () => '000000',
        consumeCode: async () => false
    }), /failed or expired/);
});

test('administrator creation is explicit, email-verified, new-account-only, and bcrypt-hashed', async () => {
    let created;
    const User = {
        exists: async (filter) => filter.email ? null : null,
        create: async (document) => { created = { ...document, _id: '665012345678901234567890', id: '665012345678901234567890' }; return created; }
    };
    const email = 'owner@example.com';
    const password = 'a-strong-owner-password';
    const record = await createOwnerAdmin({ User, bcrypt, email, name: 'Eventora Owner', password, emailVerified: true, confirmation: ADMIN_CONFIRMATION });

    assert.equal(record.role, 'admin');
    assert.equal(record.isVerified, true);
    assert.equal(record.isDemo, false);
    assert.equal(record.isLocalTest, false);
    assert.equal(Object.hasOwn(record, 'demoId'), false);
    assert.notEqual(record.password, password);
    assert.equal(await bcrypt.compare(password, record.password), true);

    let creates = 0;
    const existingUser = { exists: async (filter) => filter.email ? { isDemo: true, demoId: 'fictional-user-01' } : null, create: async () => { creates += 1; } };
    await assert.rejects(createOwnerAdmin({ User: existingUser, bcrypt, email, name: 'Owner', password, emailVerified: true, confirmation: ADMIN_CONFIRMATION }), /already exists/);
    await assert.rejects(createOwnerAdmin({ User, bcrypt, email, name: 'Owner', password, emailVerified: false, confirmation: ADMIN_CONFIRMATION }), /Verify the owner email/);
    await assert.rejects(createOwnerAdmin({ User, bcrypt, email, name: 'Owner', password, emailVerified: true, confirmation: 'yes' }), /not explicitly confirmed/);
    assert.equal(creates, 0);
});

test('a newly provisioned owner admin logs in and passes existing admin authorization', async () => {
    const User = require('../models/User');
    const authController = require('../controllers/authController');
    const { protect, admin } = require('../middleware/auth');
    const password = 'a-strong-owner-password';
    const email = 'owner-login@example.com';
    const record = {
        _id: '665012345678901234567890', id: '665012345678901234567890', name: 'Eventora Owner', email,
        password: await bcrypt.hash(password, 12), role: 'admin', isVerified: true, isDemo: false, isLocalTest: false
    };
    const previousSecret = process.env.JWT_SECRET;
    const originalFindOne = User.findOne;
    const originalFindById = User.findById;
    process.env.JWT_SECRET = 'owner-admin-provisioning-test-secret-0123456789';
    User.findOne = async (filter) => filter.email === email ? record : null;
    User.findById = () => ({ select: async () => record });

    try {
        let statusCode = 200;
        let body;
        const response = { status(code) { statusCode = code; return this; }, json(value) { body = value; return this; } };
        await authController.login({ body: { email, password } }, response);
        assert.equal(statusCode, 200);
        assert.equal(body.role, 'admin');
        assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).role, 'admin');

        const request = { headers: { authorization: `Bearer ${body.token}` } };
        let authenticated = false;
        await protect(request, response, () => { authenticated = true; });
        assert.equal(authenticated, true);
        let authorized = false;
        admin(request, response, () => { authorized = true; });
        assert.equal(authorized, true);
    } finally {
        User.findOne = originalFindOne;
        User.findById = originalFindById;
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }
});
