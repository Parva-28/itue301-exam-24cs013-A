import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { calculateCharge } from '../utils/charge.js';
import { HANDLE_WITH_CARE_FEE, priceBreakdown, roadDistanceKm } from '../utils/pricing.js';
import PageHero from '../components/PageHero.jsx';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [fragile, setFragile] = useState(false);
  const [booked, setBooked] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([apiFetch('/hubs'), apiFetch('/cities')])
      .then(([hubRes, cityRes]) => {
        setHubs(hubRes.data);
        setCities(cityRes.data);
      })
      .catch(() => setError('Unable to load hubs and cities. Please try again.'))
      .finally(() => setLoadingOptions(false));
  }, []);

  // Derived during render from state; deliberately not a useState variable
  const estimate = Number(weightKg) > 0 ? calculateCharge(Number(weightKg), serviceType) : null;
  const fromCity = cities.find((c) => c.name === hubs.find((h) => h._id === originHubId)?.city);
  const toCity = cities.find((c) => c.name === destinationCity);
  const distance = fromCity && toCity ? roadDistanceKm(fromCity, toCity) : null;
  const price =
    estimate !== null && distance !== null
      ? priceBreakdown({ weightKg: Number(weightKg), serviceType, fragile, distance })
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBooked(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/parcels', {
        method: 'POST',
        token,
        body: { originHubId, destinationCity, weightKg: Number(weightKg), serviceType, fragile },
      });
      setBooked(res.data);
      setDestinationCity('');
      setWeightKg('');
      setFragile(false);
    } catch (err) {
      if (err.status === 401) logout(); // ProtectedRoute then redirects to /
      else setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        kicker="New shipment"
        meta={`${cities.length || 40} cities across India`}
        title="Book"
        description="Pick an origin hub, choose where it is going and see the price before you confirm."
      />
      <section className="container section">
        {booked && (
          <div className="booked-banner">
            <div>
              <p className="mono accent">Parcel booked</p>
              <p className="booked-id">{booked.trackingId}</p>
              <p className="muted">
                To {booked.destinationCity} · {booked.distanceKm} km · ₹{booked.totalCharge} total · {booked.serviceType}
                {booked.fragile && ' · handle with care'}
              </p>
            </div>
            <div className="booked-actions">
              <Link to={`/track/${booked.trackingId}`} className="button">
                Track parcel <span aria-hidden="true">›</span>
              </Link>
              <Link to="/my-parcels" className="button ghost">
                My parcels
              </Link>
            </div>
          </div>
        )}
        <form onSubmit={handleSubmit} className="split">
          <div className="split-pane form">
            {loadingOptions && <p className="notice mono">Loading hubs and cities…</p>}
            <label>
              <span className="mono">Origin hub</span>
              <select value={originHubId} onChange={(e) => setOriginHubId(e.target.value)} required>
                <option value="">Select a hub</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                    {hub.name} ({hub.city}){hub.isOperational ? '' : ' - closed'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="mono">Destination city</span>
              <select value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} required>
                <option value="">Select a city</option>
                {cities.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}, {city.state}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="mono">Weight (kg)</span>
              <input
                type="number"
                min="0.1"
                max="30"
                step="any"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </label>
            <label>
              <span className="mono">Service type</span>
              <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
                <option value="standard">standard</option>
                <option value="express">express</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={fragile} onChange={(e) => setFragile(e.target.checked)} />
              <span>
                Glass or fragile item: pack it as <strong>handle with care</strong> (+₹{HANDLE_WITH_CARE_FEE})
              </span>
            </label>
          </div>
          <div className="split-pane summary">
            <p className="mono muted">Estimated charge:</p>
            <p className="price">₹{estimate ?? '___'}</p>
            <ul>
              <li>Base fare ₹50</li>
              <li>₹20 for every kilogram</li>
              <li>Express is 1.5 times the price and arrives faster</li>
            </ul>
            <dl className="breakdown">
              <div>
                <dt>Distance{distance !== null && ` (${distance.toLocaleString('en-IN')} km × ₹0.25${serviceType === 'express' ? ' × 1.5' : ''})`}</dt>
                <dd>{price ? `₹${price.distanceFee}` : '—'}</dd>
              </div>
              <div>
                <dt>Handle with care</dt>
                <dd>{fragile ? `₹${HANDLE_WITH_CARE_FEE}` : '₹0'}</dd>
              </div>
              <div className="breakdown-total">
                <dt>Total to pay</dt>
                <dd>{price ? `₹${price.totalCharge}` : '—'}</dd>
              </div>
            </dl>
            <button type="submit" className="button wide" disabled={submitting}>
              {submitting ? 'Booking…' : 'Book parcel'} <span aria-hidden="true">›</span>
            </button>
            {error && <p className="error">{error}</p>}
          </div>
        </form>
      </section>
    </>
  );
}
