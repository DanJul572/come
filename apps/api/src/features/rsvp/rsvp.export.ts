import { RSVP_ATTENDANCE_LABELS, toCsv, toWibDate, type RsvpItem } from "@come/shared";

/** The RSVP export (docs/features/09-rsvp.md rules 20–22). */

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const RSVP_CSV_HEADER = ["nama", "terdaftar", "nomor_hp", "kehadiran", "jumlah_orang", "waktu_respons"];

/** "2026-12-09T03:05:00.000Z" → "2026-12-09 10:05" (WIB, rule 20). */
export function formatWibDateTime(iso: string): string {
  return new Date(new Date(iso).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 16).replace("T", " ");
}

/** CSV text for Excel: UTF-8 BOM, comma separator, formula protection (toCsv). */
export function buildRsvpCsv(items: readonly RsvpItem[]): string {
  return toCsv([
    RSVP_CSV_HEADER,
    ...items.map((item) => [
      item.name,
      item.registered ? "ya" : "tidak",
      // Rule 20: the display format stays text in Excel; 6281234567890 would become 6,28123E+12.
      item.phoneDisplay ?? "",
      RSVP_ATTENDANCE_LABELS[item.attendance],
      String(item.pax),
      formatWibDateTime(item.respondedAt),
    ]),
  ]);
}

/** Rule 22: rsvp-<slug>-<YYYYMMDD>.csv, the day in WIB. */
export function rsvpCsvFilename(slug: string, now: Date): string {
  return `rsvp-${slug}-${toWibDate(now).replaceAll("-", "")}.csv`;
}
