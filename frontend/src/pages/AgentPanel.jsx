import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHero from '../components/PageHero.jsx';
import { NEXT_STATUS, STATUS_COLOURS } from '../utils/statusColours.js';

const FILTERS = ['active', 'all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const isActive = (p) => p.status !== 'delivered' && p.status !== 'cancelled';

function ParcelRow({ parcel, busy, onAdvance }) {
  const next = NEXT_STATUS[parcel.status];
  return (
    <tr>
      <td>
        <Link to={`/track/${parcel.trackingId}`} className="mono">
          {parcel.trackingId}
        </Link>
      </td>
      <td>{parcel.customerId?.name ?? '—'}</td>
      <td>
        {parcel.originHubId?.city ?? '—'} → {parcel.destinationCity}
        {parcel.fragile && <span className="care-tag mono small-tag">CARE</span>}
      </td>
      <td>₹{parcel.totalCharge ?? parcel.charge}</td>
      <td>
        <span className="pill" style={{ backgroundColor: STATUS_COLOURS[parcel.status] }}>
          {parcel.status}
        </span>
      </td>
      <td>
        {next ? (
          <button type="button" className="button small" disabled={busy} onClick={() => onAdvance(parcel, next)}>
            Mark {next} <span aria-hidden="true">›</span>
          </button>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
    </tr>
  );
}

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('active');

  const handleError = (err) => {
    if (err.status === 401) {
      logout();
      navigate('/', { replace: true });
    } else {
      setError(err.message);
    }
  };

  useEffect(() => {
    let ignore = false;
    Promise.all([apiFetch('/parcels', { token }), apiFetch('/hubs')])
      .then(([parcelRes, hubRes]) => {
        if (ignore) return;
        setParcels(parcelRes.data);
        setHubs(hubRes.data);
      })
      .catch((err) => !ignore && handleError(err))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [token]);

  const handleAdvance = async (parcel, status) => {
    setBusyId(parcel._id);
    setError('');
    try {
      const res = await apiFetch(`/parcels/${parcel._id}/status`, { method: 'PATCH', token, body: { status } });
      // Keep the populated customer and hub, take the new status and history from the response
      setParcels((list) =>
        list.map((p) => (p._id === parcel._id ? { ...p, status: res.data.status, history: res.data.history } : p))
      );
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleHub = async (hub) => {
    setBusyId(hub._id);
    setError('');
    try {
      const res = await apiFetch(`/hubs/${hub._id}`, { method: 'PATCH', token });
      setHubs((list) => list.map((h) => (h._id === hub._id ? res.data : h)));
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  const visible = parcels.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'active') return isActive(p);
    return p.status === filter;
  });
  const activeCount = parcels.filter(isActive).length;

  return (
    <>
      <PageHero
        kicker="Agent tools"
        meta={`${activeCount} active parcels`}
        title="Agent Panel"
        description="Move parcels from booking to doorstep and open or close hubs across India."
      />
      <section className="container section">
        {loading && <p className="notice mono">Loading parcels and hubs…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && (
          <>
            <div className="toolbar">
              <h2 className="section-title">Status updates</h2>
              <label className="mono">
                <span className="accent">Filter://</span> status
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  {FILTERS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead className="mono">
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Route</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Next step</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((parcel) => (
                    <ParcelRow
                      key={parcel._id}
                      parcel={parcel}
                      busy={busyId === parcel._id}
                      onAdvance={handleAdvance}
                    />
                  ))}
                </tbody>
              </table>
              {visible.length === 0 && <p className="notice mono">No parcels to show.</p>}
            </div>

            <h2 className="section-title spaced">Hubs</h2>
            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className={`hub ${hub.isOperational ? '' : 'closed'}`}>
                  <div>
                    <p>{hub.name}</p>
                    <p className="mono muted">
                      {hub.city} · {hub.pincode}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="button ghost small"
                    disabled={busyId === hub._id}
                    onClick={() => handleToggleHub(hub)}
                  >
                    {hub.isOperational ? 'Close' : 'Open'}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
