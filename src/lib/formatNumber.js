/**
 * Format large numbers to short form: 1200 → 1.2K, 1500000 → 1.5M
 */
export function formatNum(value) {
  const n = parseFloat(value) || 0;
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000)     return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
}

/**
 * Format currency: Rs. prefix + short form for large values
 */
export function formatCurrency(value) {
  const n = parseFloat(value) || 0;
  if (n >= 1_000_000) return `Rs.${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000)     return `Rs.${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return `Rs.${Math.round(n)}`;
}