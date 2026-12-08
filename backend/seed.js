require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');

const HUBS = [
  { name: 'Anand Central', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad West', city: 'Ahmedabad', pincode: '380015', isOperational: true },
  { name: 'Vadodara East', city: 'Vadodara', pincode: '390019', isOperational: true },
  { name: 'Surat Old Depot', city: 'Surat', pincode: '395003', isOperational: false },
];

async function seed() {
  await connectDB(process.env.MONGO_URI);
  // upsert: running the seed twice does not create duplicates
  for (const hub of HUBS) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${HUBS.length} hubs`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
