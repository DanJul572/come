import { isIsoDate } from "@come/shared";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WEEKDAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export interface DateParts {
  weekday: string;
  day: string;
  month: string;
  year: string;
}

/** "2027-06-12" → { weekday: "Sabtu", day: "12", month: "Juni", year: "2027" }, or null if not a valid date. */
export function dateParts(isoDate: string): DateParts | null {
  if (!isIsoDate(isoDate)) return null;
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { weekday: WEEKDAYS[weekday]!, day: String(day), month: MONTHS[month - 1]!, year: String(year) };
}

/** Font size of the couple's names: large for short names, smaller so a long one stays on one line. */
export function nameSizeClass(...names: string[]): string {
  const longest = Math.max(0, ...names.map((name) => name.length));
  if (longest <= 5) return "text-[5.5rem]";
  if (longest <= 7) return "text-[4rem]";
  if (longest <= 9) return "text-[3.25rem]";
  return "text-[2.75rem]";
}
