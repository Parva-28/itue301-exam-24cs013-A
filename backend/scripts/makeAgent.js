// Promotes an already registered account to agent, directly in MongoDB.
// Usage: npm run make-agent -- someone@example.com
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');

async function makeAgent(email) {
  if (!email) throw new Error('Usage: npm run make-agent -- <email>');
  await connectDB(process.env.MONGO_URI);
  const result = await Customer.updateOne({ email: email.trim().toLowerCase() }, { $set: { role: 'agent' } });
  console.log(result.matchedCount ? `${email} is now an agent (log in again)` : `No account with email ${email}`);
  await mongoose.disconnect();
}

makeAgent(process.argv[2]).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
