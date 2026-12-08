const STATUS_COLOURS = {
  booked: 'var(--blue)',
  'in-transit': 'var(--orange)',
  'out-for-delivery': 'var(--purple)',
  delivered: 'var(--green)',
  cancelled: 'var(--muted)', // grey
};

// Presentational only: gets data and a callback through props, never calls the API
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  return (
    <article className="card">
      <header className="card-header">
        <span className="pill" style={{ backgroundColor: STATUS_COLOURS[status] }}>
          {status}
        </span>
        {serviceType === 'express' && <span className="express-tag mono">EXPRESS</span>}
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
      </dl>
      {status === 'booked' && (
        <button type="button" className="button ghost" onClick={() => onCancel(trackingId)}>
          Cancel
        </button>
      )}
    </article>
  );
}
