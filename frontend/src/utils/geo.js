const EARTH_RADIUS_KM = 6371;
const rad = (deg) => (deg * Math.PI) / 180;

// Distance in km between two [lat, lng] points
export function distanceKm([lat1, lng1], [lat2, lng2]) {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

// Splits a route at a fraction (0 to 1) of its length: the truck's position and the part travelled
export function splitRoute(points, fraction) {
  if (points.length < 2 || fraction <= 0) return { position: points[0], travelled: [points[0]] };

  const lengths = points.slice(1).map((p, i) => distanceKm(points[i], p));
  let remaining = lengths.reduce((a, b) => a + b, 0) * Math.min(fraction, 1);

  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i]) {
      const t = lengths[i] === 0 ? 0 : remaining / lengths[i];
      const [aLat, aLng] = points[i];
      const [bLat, bLng] = points[i + 1];
      const position = [aLat + (bLat - aLat) * t, aLng + (bLng - aLng) * t];
      return { position, travelled: [...points.slice(0, i + 1), position] };
    }
    remaining -= lengths[i];
  }
  return { position: points[points.length - 1], travelled: points };
}

// Straight line with extra points, used when the road route cannot be fetched
export function straightRoute(from, to, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, i) => [
    from[0] + ((to[0] - from[0]) * i) / steps,
    from[1] + ((to[1] - from[1]) * i) / steps,
  ]);
}

export function nearestCity(point, cities) {
  let best = null;
  for (const city of cities) {
    const km = distanceKm(point, [city.lat, city.lng]);
    if (!best || km < best.km) best = { city, km };
  }
  return best;
}
