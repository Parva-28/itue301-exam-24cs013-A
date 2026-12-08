const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const httpError = require('../utils/httpError');

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 6;

// Only these fields ever leave the server (never the password hash)
function toPublicCustomer(c) {
  return { id: c._id, name: c.name, email: c.email, phone: c.phone, role: c.role };
}

async function register(req, res) {
  const { name, email, password, phone } = req.body || {}; // role is deliberately not read
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const customer = await Customer.create({ name, email, phone, password: hash });
  res.status(201).json({ success: true, data: toPublicCustomer(customer) });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  // The type check blocks query injection such as { "email": { "$ne": null } }
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw httpError(400, 'email and password are required');
  }
  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const valid = customer && (await bcrypt.compare(password, customer.password));
  if (!valid) throw httpError(401, 'Invalid email or password');

  const token = jwt.sign({ id: String(customer._id), role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  res.json({ success: true, token, customer: toPublicCustomer(customer) });
}

module.exports = { register, login };
