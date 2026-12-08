// Rubber-stamp overlay for finished parcels. It covers the whole card and ignores clicks.
const STAMPS = { cancelled: 'Cancelled', delivered: 'Delivered' };

export default function StatusStamp({ status }) {
  const label = STAMPS[status];
  if (!label) return null;
  return (
    <div className={`stamp stamp-${status}`} aria-hidden="true">
      <span>{label}</span>
    </div>
  );
}
