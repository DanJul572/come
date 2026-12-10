// A calendar day has no time zone: format it in UTC so it never moves to another day.
const paidAtFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-08" → "Sel, 8 Des 2026" (docs/features/12-pembayaran.md §8). */
export function formatPaidAt(isoDay: string): string {
  return paidAtFormat.format(new Date(`${isoDay}T00:00:00Z`));
}
