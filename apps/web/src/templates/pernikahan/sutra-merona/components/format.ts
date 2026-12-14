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
  return {
    weekday: WEEKDAYS[weekday]!,
    day: String(day).padStart(2, "0"),
    month: MONTHS[month - 1]!,
    year: String(year),
  };
}

/** 1 → "I", 4 → "IV": the chapter numbers of the love story. */
export function toRoman(value: number): string {
  const numerals: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rest = value;
  let result = "";
  for (const [amount, numeral] of numerals) {
    while (rest >= amount) {
      result += numeral;
      rest -= amount;
    }
  }
  return result;
}
