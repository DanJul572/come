import { isIsoDate } from "@come/shared";

/** "2027-06-12" → "12.06.2027", the numeric date of the editorial layout; "" if not a valid date. */
export function formatDottedDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}

/** "2027-06-12" → "12" (day of the month), or "" if not a valid date. */
export function dayOfMonth(isoDate: string): string {
  return isIsoDate(isoDate) ? isoDate.slice(8, 10) : "";
}
