import { Link } from 'react-router-dom';
import { STATUS_COLOURS } from '../utils/statusColours.js';
import StatusStamp from './StatusStamp.jsx';

// Presentational only: gets data and a callback through props, never calls the API.
// fragile and totalCharge are optional extras; charge is the paper's rule.
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  fragile = false,
  totalCharge,
}) {
  return (
    <article className={`card card-${status}`}>
      <header className="card-header">
        <span className="pill" style={{ backgroundColor: STATUS_COLOURS[status] }}>
          {status}
        </span>
        <span className="card-tags">
          {fragile && <span className="care-tag mono">HANDLE WITH CARE</span>}
          {serviceType === 'express' && <span className="express-tag mono">EXPRESS</span>}
        </span>
      </header>
      <h3>{destinationCity}</h3>
      <p className="tracking mono">{trackingId}</p>
      <dl>
        <div>
          <dt className="mono">Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt className="mono">Service</dt>
          <dd>{serviceType}</dd>
        </div>
        <div>
          <dt className="mono">Charge</dt>
          <dd>₹{charge}</dd>
        </div>
        <div>
          <dt className="mono">Total</dt>
          <dd>₹{totalCharge ?? charge}</dd>
        </div>
      </dl>
      <div className="card-actions">
        <Link to={`/track/${trackingId}`} className="button">
          Track <span aria-hidden="true">›</span>
        </Link>
        {status === 'booked' && (
          <button type="button" className="button ghost" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        )}
      </div>
      <StatusStamp status={status} />
    </article>
  );
}
