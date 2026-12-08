const { findCity } = require('../utils/indianCities');

const EARTH_RADIUS_KM = 6371;
const ROAD_FACTOR = 1.25; // roads are longer than a straight line
const MIN_DISTANCE_KM = 10; // same-city deliveries
const SPEED_KMH = { standard: 40, express: 60 };
const HUB_HANDLING_HOURS = { standard: 6, express: 2 };
const LAST_MILE_HOURS = 4;
const HOUR_MS = 3600 * 1000;

function haversineKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function roadDistanceKm(from, to) {
  return Math.max(MIN_DISTANCE_KM, Math.round(haversineKm(from, to) * ROAD_FACTOR));
}

// When the parcel entered a status (from its history), falling back to updatedAt
function enteredAt(parcel, status) {
  const entry = [...(parcel.history || [])].reverse().find((h) => h.status === status);
  return new Date(entry ? entry.at : parcel.updatedAt);
}

// Where the truck is (0 = origin hub, 1 = destination city) and when it should arrive
function progressAndEta(parcel, transitHours, now) {
  const handling = HUB_HANDLING_HOURS[parcel.serviceType] ?? HUB_HANDLING_HOURS.standard;

  switch (parcel.status) {
    case 'booked': {
      const eta = now + (handling + transitHours + LAST_MILE_HOURS) * HOUR_MS;
      return { progress: 0, eta };
    }
    case 'in-transit': {
      const start = enteredAt(parcel, 'in-transit').getTime();
      const elapsedHours = (now - start) / HOUR_MS;
      // The truck never shows as arrived until an agent marks it out for delivery
      const progress = Math.min(elapsedHours / transitHours, 0.97);
      const arrival = Math.max(start + transitHours * HOUR_MS, now);
      return { progress, eta: arrival + LAST_MILE_HOURS * HOUR_MS };
    }
    case 'out-for-delivery': {
      const start = enteredAt(parcel, 'out-for-delivery').getTime();
      return { progress: 1, eta: Math.max(start + LAST_MILE_HOURS * HOUR_MS, now) };
    }
    case 'delivered':
      return { progress: 1, eta: null, deliveredAt: enteredAt(parcel, 'delivered') };
    default: // cancelled
      return { progress: 0, eta: null };
  }
}

// Public tracking view: no customer details, only what the receiver needs
function buildTracking(parcel, now = Date.now()) {
  const hub = parcel.originHubId;
  const from = findCity(hub.city);
  const to = findCity(parcel.destinationCity);
  const distanceKm = from && to ? roadDistanceKm(from, to) : null;
  const speed = SPEED_KMH[parcel.serviceType] ?? SPEED_KMH.standard;
  const transitHours = distanceKm ? distanceKm / speed : 0;
  const { progress, eta, deliveredAt } = progressAndEta(parcel, transitHours, now);

  return {
    trackingId: parcel.trackingId,
    status: parcel.status,
    serviceType: parcel.serviceType,
    weightKg: parcel.weightKg,
    charge: parcel.charge,
    fragile: Boolean(parcel.fragile),
    distanceFee: parcel.distanceFee ?? 0,
    handlingFee: parcel.handlingFee ?? 0,
    totalCharge: parcel.totalCharge ?? parcel.charge,
    bookedAt: parcel.createdAt,
    origin: { hub: hub.name, city: hub.city, lat: from?.lat ?? null, lng: from?.lng ?? null },
    destination: { city: parcel.destinationCity, lat: to?.lat ?? null, lng: to?.lng ?? null },
    distanceKm,
    transitHours: Math.round(transitHours * 10) / 10,
    progress: Math.round(progress * 1000) / 1000,
    eta: eta ? new Date(eta) : null,
    deliveredAt: deliveredAt || null,
    history: (parcel.history || []).map((h) => ({ status: h.status, at: h.at })),
  };
}

module.exports = { buildTracking, roadDistanceKm, haversineKm };
