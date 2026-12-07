const numberFormatter = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return numberFormatter.format(Math.round(value));
}

export function formatDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return decimalFormatter.format(value);
}

/** Recibe una fracción (0.1875) y devuelve "18,75%". */
export function formatPercent(fraction: number, digits = 2): string {
  if (!Number.isFinite(fraction)) return '0%';
  return `${new Intl.NumberFormat('es-CL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(fraction * 100)}%`;
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
