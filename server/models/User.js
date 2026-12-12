const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    demoId: { type: String, unique: true, sparse: true, index: true },
    isDemo: { type: Boolean, default: false, index: true },
    isLocalTest: { type: Boolean, default: false, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isVerified: { type: Boolean, default: false },
    demoSessionId: { type: String, index: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
