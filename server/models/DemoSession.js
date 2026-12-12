const mongoose = require('mongoose');
const demoSessionSchema = new mongoose.Schema({
    role: { type: String, enum: ['user', 'admin'], required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    bookings: { type: [mongoose.Schema.Types.Mixed], default: [] },
    wishlist: { type: [mongoose.Schema.Types.Mixed], default: [] },
    waitlist: { type: [mongoose.Schema.Types.Mixed], default: [] },
    sampleCheckedIn: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('DemoSession', demoSessionSchema);
