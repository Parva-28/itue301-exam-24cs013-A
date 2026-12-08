const NodeCache = require('node-cache');

const HUBS_KEY = 'hubs:all';
const hubCache = new NodeCache({ stdTTL: 60 });

module.exports = { hubCache, HUBS_KEY };
