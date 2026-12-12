const mongoose = require('mongoose');
const waitlistSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    status: { type: String, enum: ['active', 'left'], default: 'active', index: true },
    joinedAt: { type: Date, default: Date.now },
    leftAt: Date
});
waitlistSchema.index({ userId: 1, eventId: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
module.exports = mongoose.model('Waitlist', waitlistSchema);
