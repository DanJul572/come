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

/** "2027-06-12" → "12 Juni 2027"; "" if not a valid date. */
export function formatLongDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** "2027-06-12" → "12.06.2027", the date on the cover's digital sign; "" if not a valid date. */
export function formatDotDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}
