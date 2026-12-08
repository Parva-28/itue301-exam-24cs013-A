require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const { findCity } = require('./utils/indianCities');

// One hub per major region; Surat Old Depot is closed to show isOperational: false
const HUBS = [
  { name: 'Anand Central', city: 'Anand', pincode: '388001' },
  { name: 'Ahmedabad West', city: 'Ahmedabad', pincode: '380015' },
  { name: 'Mumbai Andheri', city: 'Mumbai', pincode: '400069' },
  { name: 'Pune Hadapsar', city: 'Pune', pincode: '411028' },
  { name: 'Delhi Okhla', city: 'Delhi', pincode: '110020' },
  { name: 'Jaipur Sitapura', city: 'Jaipur', pincode: '302022' },
  { name: 'Lucknow Amausi', city: 'Lucknow', pincode: '226009' },
  { name: 'Kolkata Dankuni', city: 'Kolkata', pincode: '712311' },
  { name: 'Bengaluru Hosur Road', city: 'Bengaluru', pincode: '560068' },
  { name: 'Chennai Guindy', city: 'Chennai', pincode: '600032' },
  { name: 'Hyderabad Shamshabad', city: 'Hyderabad', pincode: '501218' },
  { name: 'Guwahati Azara', city: 'Guwahati', pincode: '781017' },
  { name: 'Surat Old Depot', city: 'Surat', pincode: '395003', isOperational: false },
];

async function seed() {
  const unknown = HUBS.filter((h) => !findCity(h.city));
  if (unknown.length) throw new Error(`No coordinates for: ${unknown.map((h) => h.city).join(', ')}`);

  await connectDB(process.env.MONGO_URI);
  // upsert: running the seed twice does not create duplicates
  for (const hub of HUBS) {
    const doc = { isOperational: true, ...hub };
    await Hub.updateOne({ name: hub.name }, { $set: doc }, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${HUBS.length} hubs`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
