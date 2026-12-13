import { isIsoDate } from "@come/shared";

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** "2027-06-12" → "12 Juni 2027"; "" if not a valid date. */
export function formatLongDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/**
 * "2027-06-12" → "Sabtu"; "" if not a valid date. Computed in UTC from the calendar date
 * alone, so the server and the browser always agree.
 */
export function formatDayName(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  return DAYS[new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay()]!;
}
