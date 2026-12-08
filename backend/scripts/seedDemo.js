// Demo data for the evaluation: a demo customer and agent, and parcels in every state.
// Passwords come from DEMO_PASSWORD in .env so no password is stored in the repository.
// Usage: npm run seed:demo   (safe to run again: it replaces only the demo customer's parcels)
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { findCity } = require('../utils/indianCities');
const { roadDistanceKm } = require('../services/tracking');
const { priceBreakdown } = require('../utils/pricing');

const HOUR = 3600 * 1000;
const DEMO_CUSTOMER = { name: 'Demo Customer', email: 'demo.customer@swiftparcel.test', phone: '+91 9000000001' };
const DEMO_AGENT = { name: 'Demo Agent', email: 'demo.agent@swiftparcel.test', phone: '+91 9000000002', role: 'agent' };

// [origin hub city, destination, kg, service, fragile, status, hours since booking, hours since each later step]
const PARCELS = [
  ['Ahmedabad', 'Guwahati', 12, 'standard', true, 'in-transit', 40, [32]],
  ['Mumbai', 'Bengaluru', 3, 'express', false, 'in-transit', 12, [9]],
  ['Jaipur', 'Amritsar', 20, 'standard', false, 'in-transit', 9, [5]],
  ['Delhi', 'Agra', 5, 'standard', false, 'out-for-delivery', 30, [26, 2]],
  ['Hyderabad', 'Visakhapatnam', 2.5, 'express', true, 'out-for-delivery', 20, [17, 1]],
  ['Kolkata', 'Patna', 2, 'standard', false, 'delivered', 70, [64, 50, 46]],
  ['Chennai', 'Kochi', 1.5, 'express', true, 'delivered', 60, [56, 44, 41]],
  ['Pune', 'Goa', 4, 'express', true, 'booked', 2, []],
  ['Lucknow', 'Varanasi', 6, 'standard', false, 'booked', 1, []],
  ['Bengaluru', 'Mysuru', 6, 'standard', false, 'cancelled', 26, [25]],
  ['Anand', 'Surat', 2, 'express', false, 'cancelled', 8, [7]],
];
const LATER_STEPS = { 'in-transit': ['in-transit'], 'out-for-delivery': ['in-transit', 'out-for-delivery'],
  delivered: ['in-transit', 'out-for-delivery', 'delivered'], cancelled: ['cancelled'], booked: [] };

async function upsertAccount(account, hash) {
  await Customer.updateOne(
    { email: account.email },
    { $set: { role: 'customer', ...account, password: hash } },
    { upsert: true, runValidators: true }
  );
  return Customer.findOne({ email: account.email });
}

function buildParcel([hubCity, destination, weightKg, serviceType, fragile, status, bookedAgo, stepsAgo], hub, customer, i) {
  const now = Date.now();
  const at = (hoursAgo) => new Date(now - hoursAgo * HOUR);
  const steps = LATER_STEPS[status].map((s, n) => ({ status: s, at: at(stepsAgo[n]) }));
  const distanceKm = roadDistanceKm(findCity(hubCity), findCity(destination));
  return {
    trackingId: `SP${now - bookedAgo * HOUR}${String(1000 + i)}`,
    customerId: customer._id,
    originHubId: hub._id,
    destinationCity: destination,
    weightKg,
    serviceType,
    fragile,
    distanceKm,
    ...priceBreakdown({ weightKg, serviceType, fragile, distanceKm }),
    status,
    history: [{ status: 'booked', at: at(bookedAgo) }, ...steps],
    createdAt: at(bookedAgo),
    updatedAt: steps.length ? steps[steps.length - 1].at : at(bookedAgo),
  };
}

async function seedDemo() {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 6) throw new Error('Set DEMO_PASSWORD (6+ characters) in backend/.env first');

  await connectDB(process.env.MONGO_URI);
  const hash = await bcrypt.hash(password, 10);
  const customer = await upsertAccount(DEMO_CUSTOMER, hash);
  await upsertAccount(DEMO_AGENT, hash);

  const hubs = await Hub.find().lean();
  const hubIn = (city) => hubs.find((h) => h.city === city);
  const missing = PARCELS.filter(([city]) => !hubIn(city)).map(([city]) => city);
  if (missing.length) throw new Error(`Run npm run seed first (no hub in ${missing.join(', ')})`);

  await Parcel.deleteMany({ customerId: customer._id });
  const docs = PARCELS.map((row, i) => buildParcel(row, hubIn(row[0]), customer, i));
  // timestamps:false keeps the back-dated createdAt/updatedAt instead of "now"
  await Parcel.insertMany(docs, { timestamps: false });

  console.log(`Demo customer: ${DEMO_CUSTOMER.email}`);
  console.log(`Demo agent:    ${DEMO_AGENT.email}`);
  console.log(`Password: the DEMO_PASSWORD in backend/.env. ${docs.length} parcels created.`);
  await mongoose.disconnect();
}

seedDemo().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
