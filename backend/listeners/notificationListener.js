const { setTimeout: delay } = require('node:timers/promises');
const parcelEvents = require('../events/parcelEvents');

const SMS_DELAY_MS = 2000;

async function sendSms({ trackingId, destinationCity, email }) {
  console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} -> ${email}`);
  await delay(SMS_DELAY_MS); // stands in for a slow SMS gateway
  console.log(`[NOTIFY] done  ${new Date().toISOString()} ${trackingId} to ${destinationCity}`);
}

parcelEvents.on('parcel-booked', async (payload) => {
  // emit() does not await listeners, so errors must be caught here or the process crashes
  try {
    await sendSms(payload);
  } catch (err) {
    console.error('[NOTIFY] failed:', err.message);
  }
});
