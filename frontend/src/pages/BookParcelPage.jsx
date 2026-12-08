import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { calculateCharge } from '../utils/charge.js';
import PageHero from '../components/PageHero.jsx';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [trackingId, setTrackingId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch('/hubs')
      .then((res) => setHubs(res.data))
      .catch(() => setError('Unable to load hubs. Please try again.'))
      .finally(() => setLoadingHubs(false));
  }, []);

  // Derived during render from state; deliberately not a useState variable
  const estimate = Number(weightKg) > 0 ? calculateCharge(Number(weightKg), serviceType) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setTrackingId('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/parcels', {
        method: 'POST',
        token,
        body: { originHubId, destinationCity, weightKg: Number(weightKg), serviceType },
      });
      setTrackingId(res.data.trackingId);
      setDestinationCity('');
      setWeightKg('');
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
        meta="₹50 + ₹20 per kg"
        title="Book"
        description="Pick an origin hub, tell us where it is going and see the price before you confirm."
      />
      <section className="container section">
        <form onSubmit={handleSubmit} className="split">
          <div className="split-pane form">
            {loadingHubs && <p className="notice mono">Loading hubs…</p>}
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
              <input value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} required />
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
          </div>
          <div className="split-pane summary">
            <p className="mono muted">Estimated charge:</p>
            <p className="price">₹{estimate ?? '___'}</p>
            <ul>
              <li>Base fare ₹50</li>
              <li>₹20 for every kilogram</li>
              <li>Express is 1.5 times the standard price</li>
            </ul>
            <button type="submit" className="button wide" disabled={submitting}>
              {submitting ? 'Booking…' : 'Book parcel'} <span aria-hidden="true">›</span>
            </button>
            {trackingId && <p className="success">Parcel booked! Tracking ID: {trackingId}</p>}
            {error && <p className="error">{error}</p>}
          </div>
        </form>
      </section>
    </>
  );
}
