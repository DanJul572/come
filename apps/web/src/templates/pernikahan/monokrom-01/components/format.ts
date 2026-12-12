import { isIsoDate } from "@come/shared";

/** "2027-06-12" → "12 · 06 · 2027", the compact date of the cover; "" if not a valid date. */
export function formatSpacedDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day} · ${month} · ${year}`;
}
