const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    demoId: { type: String, unique: true, sparse: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    quantity: { type: Number, required: true, min: 1, max: 10, default: 1 },
    status: { type: String, enum: ['confirmed', 'cancelled', 'pending', 'rejected'], default: 'pending', index: true },
    paymentStatus: { type: String, enum: ['paid', 'not_paid'], default: 'not_paid' },
    amount: { type: Number, required: true },
    bookedAt: { type: Date, default: Date.now, index: true },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    cancelledAt: { type: Date }
}, { timestamps: true });

bookingSchema.index({ userId: 1, bookedAt: -1 });
bookingSchema.index({ eventId: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
