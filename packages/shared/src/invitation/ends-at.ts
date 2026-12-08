/**
 * Dates the admin picks as a DAY but that are stored as a moment (timestamptz):
 * ends_at and rsvp_deadline end at 23:59:59 WIB on that day (rules 13 and 19).
 * WIB is UTC+7 all year (no daylight saving), so a fixed offset is exact.
 */

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** "2026-12-31" → the moment 2026-12-31 23:59:59 WIB (= 16:59:59 UTC). Input must be a valid YYYY-MM-DD. */
export function endOfDayWib(isoDate: string): Date {
  return new Date(`${isoDate}T23:59:59.000+07:00`);
}

/** The calendar day (YYYY-MM-DD) of a moment, as seen in WIB. */
export function toWibDate(moment: Date | string): string {
  return new Date(new Date(moment).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** Today in WIB, e.g. for the minimum of a date input. */
export function todayWib(now: Date = new Date()): string {
  return toWibDate(now);
}
