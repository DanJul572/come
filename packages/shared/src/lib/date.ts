const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** true for a real calendar date written as YYYY-MM-DD ("2026-02-30" is false). */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

// A calendar date has no time zone, so it is formatted in UTC: formatting it in the
// viewer's zone could move it to the previous day.
const longDateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-12" → "Sabtu, 12 Desember 2026". Returns the input unchanged if it is not a valid date. */
export function formatLongDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  return longDateFormat.format(new Date(Date.UTC(year, month - 1, day)));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-10" + 7 → "2026-12-17". Input must be a valid YYYY-MM-DD. */
export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from one calendar date to another: ("2026-12-10", "2026-12-17") → 7; earlier → negative. */
export function daysBetween(fromIsoDate: string, toIsoDate: string): number {
  return Math.round((Date.parse(`${toIsoDate}T00:00:00Z`) - Date.parse(`${fromIsoDate}T00:00:00Z`)) / DAY_MS);
}
