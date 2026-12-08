import { isIsoDate } from "@come/shared";

/** The fields of an event item the helpers below need (Pernikahan: acara.items[n]). */
export interface EventTimeFields {
  tanggal: string;
  jamMulai: string;
  jamSelesai?: string;
  zonaWaktu: "WIB" | "WITA" | "WIT";
}

const UTC_OFFSETS: Record<EventTimeFields["zonaWaktu"], string> = {
  WIB: "+07:00",
  WITA: "+08:00",
  WIT: "+09:00",
};

/**
 * Start of the event as a timestamp (ms), in the event's own time zone, so the
 * countdown is right for a guest in any zone. Without a start time: midnight.
 * null while the date is empty or invalid (draft content).
 */
export function getEventStartTime(event: EventTimeFields): number | null {
  if (!isIsoDate(event.tanggal)) return null;
  const time = /^\d{2}:\d{2}$/.test(event.jamMulai) ? event.jamMulai : "00:00";
  return Date.parse(`${event.tanggal}T${time}:00${UTC_OFFSETS[event.zonaWaktu]}`);
}

/** "08:00" → "08.00" (the Indonesian way of writing a time). */
function formatTime(time: string): string {
  return time.replace(":", ".");
}

/**
 * "08.00 – 10.00 WIB", or "11.00 WIB – selesai" without an end time.
 * Empty string while the start time is empty.
 */
export function formatEventTime(event: EventTimeFields): string {
  if (!event.jamMulai) return "";
  const start = formatTime(event.jamMulai);
  return event.jamSelesai
    ? `${start} – ${formatTime(event.jamSelesai)} ${event.zonaWaktu}`
    : `${start} ${event.zonaWaktu} – selesai`;
}
