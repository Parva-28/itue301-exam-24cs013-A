const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email is not valid'],
    },
    // select:false keeps the hash out of every query unless we ask for it
    password: { type: String, required: [true, 'password is required'], select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' },
  },
  { timestamps: true, collection: 'Customer' }
);

module.exports = mongoose.model('Customer', customerSchema);
