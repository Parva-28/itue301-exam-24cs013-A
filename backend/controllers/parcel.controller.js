const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');
const calculateCharge = require('../utils/charge');
const generateTrackingId = require('../utils/trackingId');
const httpError = require('../utils/httpError');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

async function findOriginHub(id) {
  // Only a string ObjectId is queried, so an object such as { "$ne": null } cannot match
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) return null;
  return Hub.findById(id);
}

async function bookParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

  const hub = await findOriginHub(originHubId);
  if (!hub || !hub.isOperational) {
    throw httpError(400, 'Origin hub does not exist or is not operational');
  }
  const customer = await Customer.findById(req.user.id);
  if (!customer) throw httpError(401, 'Account no longer exists');

  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: customer._id,
    originHubId: hub._id,
    destinationCity,
    weightKg,
    serviceType,
    charge: calculateCharge(weightKg, serviceType), // any client-sent charge is ignored
  });

  // The listener is async, so emit() returns at once and the response is not delayed
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });

  res.status(201).json({ success: true, data: parcel });
}

async function myParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');
  res.json({ success: true, data: parcels });
}

// Updates only if the status is still what we read, so two users cannot overwrite each other
async function changeStatus(parcel, status) {
  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) throw httpError(409, 'Parcel was changed by someone else, please reload');
  return updated;
}

async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) throw httpError(404, 'Parcel not found');
  if (String(parcel.customerId) !== req.user.id) {
    throw httpError(403, 'You can only cancel your own parcel');
  }
  if (parcel.status !== 'booked') throw httpError(400, 'Only booked parcels can be cancelled');

  res.json({ success: true, data: await changeStatus(parcel, 'cancelled') });
}

async function updateStatus(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) throw httpError(404, 'Parcel not found');

  const next = req.body?.status;
  const currentIndex = FLOW.indexOf(parcel.status); // -1 for cancelled
  if (currentIndex === -1 || FLOW.indexOf(next) !== currentIndex + 1) {
    throw httpError(400, `Cannot move a parcel from ${parcel.status} to ${next}`);
  }

  res.json({ success: true, data: await changeStatus(parcel, next) });
}

module.exports = { bookParcel, myParcels, cancelParcel, updateStatus };
