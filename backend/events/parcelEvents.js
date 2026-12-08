const EventEmitter = require('node:events');

class ParcelEvents extends EventEmitter {}

// require() caches modules, so every file that imports this gets the same instance
module.exports = new ParcelEvents();
