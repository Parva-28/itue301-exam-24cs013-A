const { SERVICE_TYPES } = require('../models/Parcel');
const httpError = require('../utils/httpError');

// Rejects a bad body before any database call is made
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    return next(httpError(400, 'destinationCity is required'));
  }
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    return next(httpError(400, 'weightKg must be a number'));
  }
  if (req.body.fragile !== undefined && typeof req.body.fragile !== 'boolean') {
    return next(httpError(400, 'fragile must be true or false'));
  }
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    return next(httpError(400, `serviceType must be one of: ${SERVICE_TYPES.join(', ')}`));
  }
  return next();
}

module.exports = validateParcel;
