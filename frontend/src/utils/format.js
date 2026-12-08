const DATE_TIME = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDateTime(value) {
  return value ? DATE_TIME.format(new Date(value)) : '';
}

// "in about 5 h", "in about 2 days"
export function timeUntil(value, now = Date.now()) {
  const hours = (new Date(value).getTime() - now) / 3600000;
  if (hours < 1) return 'within the hour';
  if (hours < 48) return `in about ${Math.round(hours)} h`;
  return `in about ${Math.round(hours / 24)} days`;
}
