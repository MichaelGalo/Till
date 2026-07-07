export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export function formatCurrencyCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000)     return `$${(value / 1_000).toFixed(1)}K`;
  return formatCurrency(value);
}

export function formatWithCommas(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function parseCurrency(str: string): number {
  const cleaned = str.replace(/[$,\s]/g, "");
  return parseFloat(cleaned);
}

export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}
