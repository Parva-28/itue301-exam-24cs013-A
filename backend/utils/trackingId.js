const { randomInt } = require('node:crypto');

// SP + milliseconds timestamp + 4 random digits; the unique index is the final guarantee
function generateTrackingId() {
  return `SP${Date.now()}${randomInt(1000, 10000)}`;
}

module.exports = generateTrackingId;
