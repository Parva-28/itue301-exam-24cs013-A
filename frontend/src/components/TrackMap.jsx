import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { splitRoute, straightRoute } from '../utils/geo.js';

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'; // darkened with CSS to match the theme
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · routes <a href="https://project-osrm.org">OSRM</a>';
const ROUTE_TIMEOUT_MS = 6000;

const truckIcon = L.divIcon({
  className: 'truck-marker',
  html: `<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
    <rect x="1" y="9" width="19" height="13" rx="1"/><path d="M20 13h6l5 5v4H20z"/>
    <circle cx="8" cy="24" r="3"/><circle cx="25" cy="24" r="3"/></svg>`,
  iconSize: [34, 34],
  iconAnchor: [17, 20],
});

// Road route from the public OSRM server, or a straight line if it is unreachable
async function fetchRoute(from, to, signal) {
  const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('route unavailable');
  const json = await res.json();
  return json.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
}

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(points, { padding: [48, 48] });
  }, [map, points]);
  return null;
}

export default function TrackMap({ from, to, progress, fromLabel, toLabel, onTruckMove }) {
  const fallback = useMemo(() => straightRoute(from, to), [from, to]);
  const [route, setRoute] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ROUTE_TIMEOUT_MS);
    fetchRoute(from, to, controller.signal)
      .then(setRoute)
      .catch(() => setRoute(null)) // keep the straight line
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [from, to]);

  const points = route || fallback;
  const { position, travelled } = useMemo(() => splitRoute(points, progress), [points, progress]);

  useEffect(() => {
    onTruckMove?.(position);
  }, [position, onTruckMove]);

  return (
    <MapContainer className="track-map" center={from} zoom={5} scrollWheelZoom={false}>
      <TileLayer url={TILES} attribution={ATTRIBUTION} />
      <FitBounds points={points} />
      <Polyline positions={points} pathOptions={{ color: '#5b6661', weight: 4, dashArray: '6 8' }} />
      <Polyline positions={travelled} pathOptions={{ color: '#4fd08f', weight: 5 }} />
      <CircleMarker center={from} radius={8} pathOptions={{ color: '#4fd08f', fillOpacity: 1 }}>
        <Tooltip permanent direction="top" offset={[0, -8]}>{fromLabel}</Tooltip>
      </CircleMarker>
      <CircleMarker center={to} radius={8} pathOptions={{ color: '#5aa2ff', fillOpacity: 1 }}>
        <Tooltip permanent direction="top" offset={[0, -8]}>{toLabel}</Tooltip>
      </CircleMarker>
      <Marker position={position} icon={truckIcon} />
    </MapContainer>
  );
}
