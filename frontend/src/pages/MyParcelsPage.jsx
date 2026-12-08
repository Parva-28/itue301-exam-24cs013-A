import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ParcelCard from '../components/ParcelCard.jsx';
import PageHero from '../components/PageHero.jsx';

const FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const LOAD_ERROR = 'Unable to load your parcels. Please try again.';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState('All');

  const handleUnauthorised = () => {
    logout();
    navigate('/', { replace: true });
  };

  useEffect(() => {
    let ignore = false; // stops a stale response from updating state after unmount

    async function load() {
      try {
        const res = await apiFetch('/parcels/my', { token });
        if (!ignore) setParcels(res.data);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) handleUnauthorised();
        else setError(LOAD_ERROR);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [token]);

  const handleCancel = async (trackingId) => {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    setActionError('');
    try {
      const res = await apiFetch(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      // Replace just this parcel from the response; no re-fetch of the list
      setParcels((list) =>
        list.map((p) => (p._id === res.data._id ? { ...p, status: res.data.status } : p))
      );
    } catch (err) {
      if (err.status === 401) handleUnauthorised();
      else setActionError(err.message);
    }
  };

  // Filtering happens at render time on the full array, so no new request is made
  const visible = filter === 'All' ? parcels : parcels.filter((p) => p.status === filter);

  const renderList = () => {
    if (loading) return <p className="notice mono">Loading your parcels…</p>;
    if (error) return <p className="error">{error}</p>;

    return (
      <>
        <div className="toolbar">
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
        {actionError && <p className="error">{actionError}</p>}
        {visible.length === 0 && <p className="notice mono">No parcels to show.</p>}
        <div className="grid">
          {visible.map((p) => (
            <ParcelCard
              key={p._id}
              trackingId={p.trackingId}
              destinationCity={p.destinationCity}
              weightKg={p.weightKg}
              serviceType={p.serviceType}
              status={p.status}
              charge={p.charge}
              fragile={p.fragile}
              totalCharge={p.totalCharge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      </>
    );
  };

  return (
    <>
      <PageHero
        kicker="Shipment library"
        meta={`${parcels.length} parcels`}
        title="My Parcels"
        description="Every parcel you have booked, newest first. Filter by status or cancel one that has not left the hub."
      />
      <section className="container section">{renderList()}</section>
    </>
  );
}
