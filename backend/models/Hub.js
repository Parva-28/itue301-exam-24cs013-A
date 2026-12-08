const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true },
    city: { type: String, required: [true, 'city is required'], trim: true },
    pincode: {
      type: String,
      required: [true, 'pincode is required'],
      match: [/^\d{6}$/, 'pincode must be 6 digits'],
    },
    isOperational: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'Hub' }
);

module.exports = mongoose.model('Hub', hubSchema);
