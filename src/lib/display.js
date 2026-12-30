const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});

export function formatInr(value, unavailable = 'Not available') {
  if (value == null) return unavailable;
  return (value < 0 ? '−' : '') + currency.format(Math.abs(value));
}

export function formatPercent(value) {
  if (value == null) return 'Not available';
  return (value < 0 ? '−' : '') + Math.abs(value).toFixed(1) + '%';
}
