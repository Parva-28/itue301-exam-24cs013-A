import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import PageHero from '../components/PageHero.jsx';
import TrackMap from '../components/TrackMap.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import { STATUS_COLOURS } from '../utils/statusColours.js';
import { formatDateTime, timeUntil } from '../utils/format.js';
import { nearestCity } from '../utils/geo.js';

const REFRESH_MS = 30000;
const NEAR_CITY_KM = 80;

// Where the truck is, in words
function truckSummary(parcel, truck, cities) {
  const { status, origin, destination } = parcel;
  if (status === 'booked') return `Waiting at ${origin.hub}, ${origin.city}`;
  if (status === 'cancelled') return `Cancelled at ${origin.hub}`;
  if (status === 'out-for-delivery') return `Out for delivery in ${destination.city}`;
  if (status === 'delivered') return `Delivered in ${destination.city}`;
  const near = truck && cities.length ? nearestCity(truck, cities) : null;
  if (near && near.km <= NEAR_CITY_KM) return `On the road near ${near.city.name}, ${near.city.state}`;
  return `On the highway between ${origin.city} and ${destination.city}`;
}

function ArrivalBlock({ parcel }) {
  if (parcel.status === 'delivered') {
    return (
      <>
        <p className="mono muted">Delivered</p>
        <p className="eta">{formatDateTime(parcel.deliveredAt)}</p>
      </>
    );
  }
  if (parcel.status === 'cancelled') {
    return (
      <>
        <p className="mono muted">Status</p>
        <p className="eta">Cancelled</p>
      </>
    );
  }
  return (
    <>
      <p className="mono muted">Estimated arrival</p>
      <p className="eta">{formatDateTime(parcel.eta)}</p>
      <p className="muted">{timeUntil(parcel.eta)}</p>
    </>
  );
}

function TrackingResult({ parcel, cities }) {
  const [truck, setTruck] = useState(null);
  const from = useMemo(() => [parcel.origin.lat, parcel.origin.lng], [parcel.origin.lat, parcel.origin.lng]);
  const to = useMemo(
    () => [parcel.destination.lat, parcel.destination.lng],
    [parcel.destination.lat, parcel.destination.lng]
  );
  const hasCoordinates = from.every(Number.isFinite) && to.every(Number.isFinite);
  const percent = Math.round(parcel.progress * 100);

  return (
    <div className="track-layout">
      <div className="track-map-pane">
        {hasCoordinates ? (
          <TrackMap
            from={from}
            to={to}
            progress={parcel.progress}
            fromLabel={parcel.origin.city}
            toLabel={parcel.destination.city}
            onTruckMove={setTruck}
          />
        ) : (
          <p className="notice mono">Map not available for this route.</p>
        )}
      </div>

      <aside className="track-info">
        <div className="card-header">
          <span className="pill" style={{ backgroundColor: STATUS_COLOURS[parcel.status] }}>
            {parcel.status}
          </span>
          <span className="card-tags">
            {parcel.fragile && <span className="care-tag mono">HANDLE WITH CARE</span>}
            {parcel.serviceType === 'express' && <span className="express-tag mono">EXPRESS</span>}
          </span>
        </div>

        <ArrivalBlock parcel={parcel} />

        <div className="route-line">
          <div>
            <p className="mono muted">From</p>
            <p>{parcel.origin.city}</p>
            <p className="muted small">{parcel.origin.hub}</p>
          </div>
          <span aria-hidden="true">→</span>
          <div>
            <p className="mono muted">To</p>
            <p>{parcel.destination.city}</p>
          </div>
        </div>

        <div className="progress" aria-label={`${percent}% of the way`}>
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="truck-where">
          <strong>{truckSummary(parcel, truck, cities)}</strong>
          <span className="mono muted">{percent}% of {parcel.distanceKm?.toLocaleString('en-IN')} km</span>
        </p>

        <StatusTimeline history={parcel.history} status={parcel.status} />

        <dl className="facts">
          <div>
            <dt className="mono">Weight</dt>
            <dd>{parcel.weightKg} kg</dd>
          </div>
          <div>
            <dt className="mono">Charge</dt>
            <dd>₹{parcel.charge}</dd>
          </div>
          <div>
            <dt className="mono">Distance fee</dt>
            <dd>₹{parcel.distanceFee}</dd>
          </div>
          <div>
            <dt className="mono">Care fee</dt>
            <dd>₹{parcel.handlingFee}</dd>
          </div>
          <div>
            <dt className="mono">Total</dt>
            <dd>₹{parcel.totalCharge}</dd>
          </div>
          <div>
            <dt className="mono">Drive time</dt>
            <dd>{parcel.transitHours} h</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}

export default function TrackPage() {
  const { trackingId = '' } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(trackingId);
  const [parcel, setParcel] = useState(null);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/cities')
      .then((res) => setCities(res.data))
      .catch(() => setCities([])); // only used for the "near city" text
  }, []);

  useEffect(() => {
    setQuery(trackingId);
    setParcel(null);
    setError('');
    if (!trackingId) return undefined;

    let ignore = false;
    async function load(showLoading) {
      if (showLoading) setLoading(true);
      try {
        const res = await apiFetch(`/parcels/track/${encodeURIComponent(trackingId)}`);
        if (!ignore) {
          setParcel(res.data);
          setError('');
        }
      } catch (err) {
        if (!ignore) setError(err.status === 404 ? err.message : 'Unable to load tracking. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load(true);
    const timer = setInterval(() => load(false), REFRESH_MS); // the truck keeps moving
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [trackingId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = query.trim();
    if (id) navigate(`/track/${encodeURIComponent(id)}`);
  };

  return (
    <>
      <PageHero
        kicker="Live tracking"
        meta={trackingId || 'Enter a tracking ID'}
        title="Track"
        description="Follow your parcel on the map from the origin hub to its destination, with a live arrival estimate."
      />
      <section className="container section">
        <form className="track-search" onSubmit={handleSubmit}>
          <label className="mono" htmlFor="tracking-id">
            <span className="accent">Tracking://</span>
          </label>
          <input
            id="tracking-id"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. SP17964151234561234"
            required
          />
          <button type="submit" className="button">
            Track <span aria-hidden="true">›</span>
          </button>
        </form>

        {loading && <p className="notice mono">Locating your parcel…</p>}
        {error && <p className="error">{error}</p>}
        {parcel && <TrackingResult parcel={parcel} cities={cities} />}
      </section>
    </>
  );
}
