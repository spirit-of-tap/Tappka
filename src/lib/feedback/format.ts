const MINUTE_MS = 60 * 1000;
const RELATIVE_STEPS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['minute', 60],
  ['hour', 24],
  ['day', 30],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
];

const relativeFormatter = new Intl.RelativeTimeFormat('cs', { numeric: 'auto' });

/** "před 3 dny", "včera", "před 2 měsíci" — Czech relative time from `now`. */
export function formatRelativeCz(iso: string, now: Date = new Date()): string {
  const diffMinutes = (Date.parse(iso) - now.getTime()) / MINUTE_MS;
  let value = diffMinutes;
  for (const [unit, size] of RELATIVE_STEPS) {
    if (Math.abs(value) < size) return relativeFormatter.format(Math.round(value), unit);
    value /= size;
  }
  return relativeFormatter.format(Math.round(value), 'year');
}

export function formatDateCz(iso: string): string {
  return new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Avatar fallback initials: "Jan Novák" → "JN", single word → first two letters. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
