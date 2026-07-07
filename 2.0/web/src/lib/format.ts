export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCurrencyCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${Math.round(abs)}`;
}

export function formatWithCommas(n: number): string {
  return Math.round(Math.max(0, n)).toLocaleString("en-US");
}

export function parseCurrency(str: string): number {
  const n = parseFloat(String(str).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

export function formatPct(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

export function formatDuration(months: number): string {
  if (months === 0) return "Paid Off";
  const years = Math.floor(months / 12);
  const mo    = months % 12;
  if (years === 0) return `${mo}mo`;
  if (mo === 0)    return `${years}yr`;
  return `${years}yr ${mo}mo`;
}
