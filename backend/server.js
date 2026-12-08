require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
require('./listeners/notificationListener'); // registered once, at server start

const REQUIRED = ['MONGO_URI', 'JWT_SECRET', 'PORT'];

async function start() {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}`);

  await connectDB(process.env.MONGO_URI);
  console.log('MongoDB connected');
  app.listen(process.env.PORT, (err) => {
    if (err) throw err;
    console.log(`API running on http://localhost:${process.env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
