// Colour map for the status pill badge
export const STATUS_COLOURS = {
  booked: 'var(--blue)',
  'in-transit': 'var(--orange)',
  'out-for-delivery': 'var(--purple)',
  delivered: 'var(--green)',
  cancelled: 'var(--muted)',
};

export const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};
