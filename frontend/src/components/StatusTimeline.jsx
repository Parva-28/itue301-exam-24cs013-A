import { formatDateTime } from '../utils/format.js';

const STEPS = [
  { status: 'booked', label: 'Booked' },
  { status: 'in-transit', label: 'In transit' },
  { status: 'out-for-delivery', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export default function StatusTimeline({ history, status }) {
  const timeOf = (s) => history.find((h) => h.status === s)?.at;
  const currentIndex = STEPS.findIndex((s) => s.status === status);

  return (
    <ol className="timeline">
      {STEPS.map((step, i) => {
        const at = timeOf(step.status);
        const state = at ? (i === currentIndex ? 'current' : 'done') : 'pending';
        return (
          <li key={step.status} className={state}>
            <span className="timeline-dot" />
            <span>{step.label}</span>
            <span className="mono muted">{at ? formatDateTime(at) : 'Pending'}</span>
          </li>
        );
      })}
      {status === 'cancelled' && (
        <li className="cancelled">
          <span className="timeline-dot" />
          <span>Cancelled</span>
          <span className="mono muted">{formatDateTime(timeOf('cancelled'))}</span>
        </li>
      )}
    </ol>
  );
}
