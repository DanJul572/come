// All times are shown in Asia/Jakarta (WIB), whatever the browser's own time zone is
// (docs/01-arsitektur.md §4).
const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

/** "2026-12-08T04:05:00.000Z" → "8 Des 2026, 11.05 WIB". */
export function formatDateTime(iso: string): string {
  return `${dateTimeFormat.format(new Date(iso))} WIB`;
}

// A calendar day has no time zone: format it in UTC so it never moves to another day.
const dayFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-12-12" → "12 Des 2026". */
export function formatDay(isoDay: string): string {
  return dayFormat.format(new Date(`${isoDay}T00:00:00Z`));
}

const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 150000 → "150.000" (Indonesian thousands separator). */
export function formatThousands(value: number): string {
  return numberFormat.format(value);
}

/** 150000 → "Rp150.000". */
export function formatRupiah(value: number): string {
  return `Rp${formatThousands(value)}`;
}
