const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    ticketRef: { type: String, required: true, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seatIndex: { type: Number, required: true, min: 1 },
    isDemo: { type: Boolean, default: false, index: true },
    tokenHash: { type: String, index: true },
    status: { type: String, enum: ['issued', 'checked_in', 'revoked'], default: 'issued', index: true },
    issuedAt: { type: Date, default: Date.now },
    checkedInAt: Date,
    revokedAt: Date
}, { timestamps: true });

ticketSchema.index({ bookingId: 1, seatIndex: 1 }, { unique: true });
ticketSchema.index({ eventId: 1, status: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
