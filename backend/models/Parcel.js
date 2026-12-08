const mongoose = require('mongoose');

const SERVICE_TYPES = ['standard', 'express'];
const STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    originHubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
    destinationCity: { type: String, required: [true, 'destinationCity is required'], trim: true },
    weightKg: {
      type: Number,
      required: [true, 'weightKg is required'],
      min: [0.1, 'weightKg must be at least 0.1'],
      max: [30, 'weightKg must be at most 30'],
    },
    serviceType: { type: String, enum: SERVICE_TYPES, default: 'standard' },
    charge: { type: Number, min: 0 },
    status: { type: String, enum: STATUSES, default: 'booked' },
    // Every status change with its time, used for the tracking timeline and ETA
    history: {
      type: [{ _id: false, status: { type: String, enum: STATUSES, required: true }, at: { type: Date, required: true } }],
      default: () => [{ status: 'booked', at: new Date() }],
    },
  },
  { timestamps: true, collection: 'Parcel' }
);

// Serves "my parcels, newest first" directly from the index
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
module.exports.SERVICE_TYPES = SERVICE_TYPES;
