import { daysBetween, formatLongDate, toWibDate } from "@come/shared";

/** Texts of the Ringkasan page (docs/features/13-dashboard-admin.md §5). Pure, so they are unit-tested. */

// A calendar day has no time zone: format it in UTC so it never moves to another day.
const weekdayDayFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-12-17" → "Kam, 17 Des 2026". */
export function formatWeekdayDay(isoDay: string): string {
  return weekdayDayFormat.format(new Date(`${isoDay}T00:00:00Z`));
}

/** (2026, 12) → "Desember 2026". */
export function formatMonth(year: number, month: number): string {
  return monthFormat.format(new Date(Date.UTC(year, month - 1, 1)));
}

/** Rule 8: time left until ends_at, in WIB days: "hari ini", "besok", "3 hari lagi". */
export function endsInText(today: string, endsAt: string): string {
  const days = daysBetween(today, toWibDate(endsAt));
  if (days <= 0) return "hari ini";
  if (days === 1) return "besok";
  return `${days} hari lagi`;
}

/** Rule 13: "hari ini", "kemarin", "3 hari lalu"; after 30 days the date itself. */
export function changedAgoText(today: string, changedAt: string): string {
  const day = toWibDate(changedAt);
  const days = daysBetween(day, today);
  if (days <= 0) return "hari ini";
  if (days === 1) return "kemarin";
  if (days <= 30) return `${days} hari lalu`;
  return formatWeekdayDay(day);
}

interface ReminderSource {
  title: string;
  slug: string;
  customerName: string | null;
  endsAt: string;
}

/** Rule 9: the opening text of the WhatsApp reminder; the admin can still change it in WhatsApp. */
export function reminderText({ title, slug, customerName, endsAt }: ReminderSource): string {
  const greeting = customerName?.trim() ? `Halo ${customerName.trim()},` : "Halo,";
  const name = title.trim() || slug;
  return `${greeting} undangan "${name}" akan berakhir pada ${formatLongDate(toWibDate(endsAt))}. Jika ingin memperpanjang, silakan balas pesan ini.`;
}
