import { toCsv, toWibDate, type WishItem } from "@come/shared";
import { formatWibDateTime } from "../rsvp";

/** The wishes export (docs/features/17-ucapan.md rules 30–31). */

export const WISH_CSV_HEADER = ["nama", "terdaftar", "ucapan", "status", "waktu"];

/**
 * CSV text for Excel: UTF-8 BOM, comma separator, formula protection (toCsv). A line
 * break inside a wish stays inside its cell, because toCsv quotes such a cell (rule 30).
 */
export function buildWishCsv(items: readonly WishItem[]): string {
  return toCsv([
    WISH_CSV_HEADER,
    ...items.map((item) => [
      item.name,
      item.registered ? "ya" : "tidak",
      item.message,
      item.isHidden ? "Tersembunyi" : "Tampil",
      formatWibDateTime(item.sentAt),
    ]),
  ]);
}

/** Rule 31: ucapan-<slug>-<YYYYMMDD>.csv, the day in WIB. */
export function wishCsvFilename(slug: string, now: Date): string {
  return `ucapan-${slug}-${toWibDate(now).replaceAll("-", "")}.csv`;
}
