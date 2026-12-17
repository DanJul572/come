/**
 * The time of a wish (docs/features/17-ucapan.md rule 14): "baru saja", "5 menit lalu",
 * "2 jam lalu", "3 hari lalu", then the date in WIB ("12 Jun 2027") from 7 days on.
 */

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WIB_OFFSET_MS = 7 * HOUR_MS;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function formatWishTime(iso: string, now: Date = new Date()): string {
  const time = new Date(iso);
  // A clock a little ahead on the server still reads "baru saja".
  const elapsed = Math.max(0, now.getTime() - time.getTime());
  if (elapsed < MINUTE_MS) return "baru saja";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)} menit lalu`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)} jam lalu`;
  if (elapsed < 7 * DAY_MS) return `${Math.floor(elapsed / DAY_MS)} hari lalu`;
  const wib = new Date(time.getTime() + WIB_OFFSET_MS);
  return `${wib.getUTCDate()} ${MONTHS[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
}
