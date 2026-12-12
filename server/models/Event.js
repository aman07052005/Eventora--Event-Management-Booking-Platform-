const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    demoId: { type: String, unique: true, sparse: true, index: true },
    status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled', index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true },
    endDate: { type: Date },
    location: { type: String, required: true },
    venue: { type: String },
    city: { type: String, index: true },
    organizer: { type: String },
    category: { type: String, required: true },
    totalSeats: { type: Number, required: true },
    availableSeats: { type: Number, required: true },
    image: { type: String },
    ticketPrice: { type: Number, required: true, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

eventSchema.virtual('eventStatus').get(function getEventStatus() {
    if (this.status === 'cancelled') return 'cancelled';
    if (this.date <= new Date()) return 'completed';
    if (this.availableSeats <= 0) return 'sold_out';
    return 'upcoming';
});

eventSchema.set('toJSON', { virtuals: true });
eventSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Event', eventSchema);
