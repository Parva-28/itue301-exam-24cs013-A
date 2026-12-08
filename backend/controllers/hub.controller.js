const Hub = require('../models/Hub');
const { hubCache, HUBS_KEY } = require('../cache/hubCache');
const httpError = require('../utils/httpError');

async function listHubs(req, res) {
  const cached = hubCache.get(HUBS_KEY);
  if (cached) {
    return res.set('X-Cache', 'HIT').json({ success: true, data: cached });
  }
  const hubs = await Hub.find().sort({ name: 1 }).lean();
  hubCache.set(HUBS_KEY, hubs);
  return res.set('X-Cache', 'MISS').json({ success: true, data: hubs });
}

async function toggleHub(req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) throw httpError(404, 'Hub not found');

  hub.isOperational = !hub.isOperational;
  await hub.save();
  hubCache.del(HUBS_KEY); // the next GET reads fresh data from MongoDB
  res.json({ success: true, data: hub });
}

module.exports = { listHubs, toggleHub };
