/**
 * CSV helpers of the guest import (docs/features/08-tamu.md rules 12–19). Parsing itself
 * happens in the API with csv-parse; these pieces are shared so the API, the web download
 * of failed rows and the RSVP export (fitur 09) follow the same rules.
 */

/** Rule 13: accepted column names, after normalizeCsvHeader(). The first is the official one. */
export const GUEST_CSV_NAME_HEADERS = ["nama", "name", "nama_tamu"] as const;
export const GUEST_CSV_PHONE_HEADERS = ["nomor_hp", "no_hp", "nomor_wa", "no_wa", "hp", "whatsapp", "phone"] as const;

/** Rule 17: downloadable example (toCsv adds the BOM). */
export const GUEST_IMPORT_TEMPLATE_ROWS: string[][] = [
  ["nama", "nomor_hp"],
  ["Bapak Ahmad Fauzi", "081234567890"],
  ["Ibu Siti Aminah", "+62 812-3456-7891"],
];
export const GUEST_IMPORT_TEMPLATE_FILENAME = "contoh-daftar-tamu.csv";

/** "Nomor HP", "no-hp", " NOMOR_HP " → "nomor_hp". */
export function normalizeCsvHeader(header: string): string {
  return header
    .replace(/^﻿/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export type GuestCsvColumns = { ok: true; name: number; phone: number } | { ok: false; message: string };

/** Rule 13: the positions of the name and phone columns, or the message that rejects the file. */
export function findGuestCsvColumns(headers: readonly string[]): GuestCsvColumns {
  const normalized = headers.map(normalizeCsvHeader);
  const name = normalized.findIndex((header) => (GUEST_CSV_NAME_HEADERS as readonly string[]).includes(header));
  const phone = normalized.findIndex((header) => (GUEST_CSV_PHONE_HEADERS as readonly string[]).includes(header));
  if (name >= 0 && phone >= 0) return { ok: true, name, phone };

  const missing = [name < 0 ? "nama" : null, phone < 0 ? "nomor_hp" : null].filter(Boolean).join(" dan ");
  const read = headers.map((header) => header.replace(/^﻿/, "").trim()).filter((header) => header !== "");
  const readText = read.length > 0 ? read.join(", ") : "(kosong)";
  return { ok: false, message: `Kolom ${missing} tidak ditemukan. Header yang terbaca: ${readText}.` };
}

/** Rule 12: ";" when the header line has ";" and no ",", otherwise ",". */
export function detectCsvDelimiter(headerLine: string): "," | ";" {
  return headerLine.includes(";") && !headerLine.includes(",") ? ";" : ",";
}

/** Rule 15: a number Excel turned into scientific notation, e.g. "6,28123E+12" (digits are lost). */
export function isScientificNotation(value: string): boolean {
  return /^\d+([.,]\d+)?e[+-]?\d+$/i.test(value.replace(/\s/g, ""));
}

/** Text that looks like a phone number ("+62 812-3456", "0812.3456"), which Excel reads safely. */
const PHONE_LIKE = /^\+?[\d\s\-.()]+$/;
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Rule 19: one cell of a CSV meant for Excel. Text starting with = + - @ gets a leading
 * apostrophe so Excel shows it instead of running it as a formula, except phone-like
 * text such as "+62 812…". Quotes the cell when it contains a separator, quote or newline.
 */
export function escapeCsvCell(value: string): string {
  const safe = FORMULA_START.test(value) && !PHONE_LIKE.test(value) ? `'${value}` : value;
  return /[",;\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows → CSV text for Excel: UTF-8 BOM, comma separator, CRLF line endings. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return `﻿${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}
