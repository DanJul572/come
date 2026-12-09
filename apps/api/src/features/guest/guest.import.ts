import {
  GUEST_IMPORT_EMPTY_MESSAGE,
  GUEST_IMPORT_MAX_ROWS,
  GUEST_IMPORT_SCIENTIFIC_MESSAGE,
  GUEST_IMPORT_TOO_MANY_ROWS_MESSAGE,
  GUEST_IMPORT_UNREADABLE_MESSAGE,
  INVALID_PHONE_MESSAGE,
  detectCsvDelimiter,
  findGuestCsvColumns,
  guestNameField,
  isScientificNotation,
  normalizePhone,
} from "@come/shared";
import { parse } from "csv-parse/sync";
import { AppError } from "../../shared/errors/AppError";

/**
 * Reading the guest CSV (docs/features/08-tamu.md rules 9–15): bytes → text → rows, each
 * row validated on its own. Rules that need the database (phone already registered,
 * the 1,000 limit) are checked by the service while it holds the lock.
 */

export interface ParsedGuestRow {
  /** Row number as Excel shows it (header = 1). */
  row: number;
  /** The cells as they were in the file, for the report. */
  rawName: string;
  rawPhone: string;
  /** Set when the row passed the per-row checks. */
  valid: { name: string; phone: string } | null;
  /** Why the row failed; null when valid. */
  reason: string | null;
}

/** Rule 11: UTF-8 (a BOM is dropped by TextDecoder); anything else is read as Windows-1252 (Excel "CSV"). */
export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function fileError(message: string): AppError {
  return AppError.invalidField("file", message);
}

function rowReason(name: string, phone: string): { valid: ParsedGuestRow["valid"]; reason: string | null } {
  const reasons: string[] = [];
  const parsedName = guestNameField.safeParse(name);
  if (!parsedName.success) reasons.push(parsedName.error.issues[0]?.message ?? "Nama tidak valid");

  let normalized: string | null = null;
  if (isScientificNotation(phone)) reasons.push(GUEST_IMPORT_SCIENTIFIC_MESSAGE);
  else {
    normalized = normalizePhone(phone);
    if (normalized === null) reasons.push(phone === "" ? "Nomor WA wajib diisi" : INVALID_PHONE_MESSAGE);
  }

  if (reasons.length > 0 || !parsedName.success || normalized === null) return { valid: null, reason: reasons.join("; ") };
  return { valid: { name: parsedName.data, phone: normalized }, reason: null };
}

/**
 * The file → one entry per non-empty data row, in file order. Throws a 422 on the "file"
 * field when the whole file is refused: unreadable, no name/phone column, no data, or
 * more than 1,000 data rows (rule 9).
 */
export function parseGuestCsv(bytes: Uint8Array): ParsedGuestRow[] {
  const text = decodeCsv(bytes);
  const headerLine = text.replace(/^﻿/, "").split(/\r?\n/, 1)[0] ?? "";

  let records: string[][];
  try {
    records = parse(text, {
      bom: true,
      delimiter: detectCsvDelimiter(headerLine),
      relax_column_count: true,
      // Empty lines stay as records so that index + 1 is the Excel row number (rule 14).
      skip_empty_lines: false,
    }) as string[][];
  } catch {
    throw fileError(GUEST_IMPORT_UNREADABLE_MESSAGE);
  }

  const [header, ...data] = records;
  if (!header) throw fileError(GUEST_IMPORT_EMPTY_MESSAGE);
  const columns = findGuestCsvColumns(header);
  if (!columns.ok) throw fileError(columns.message);

  const rows: ParsedGuestRow[] = [];
  data.forEach((record, index) => {
    if (record.every((cell) => cell.trim() === "")) return; // rule 14
    const rawName = (record[columns.name] ?? "").trim();
    const rawPhone = (record[columns.phone] ?? "").trim();
    rows.push({ row: index + 2, rawName, rawPhone, ...rowReason(rawName, rawPhone) });
  });

  if (rows.length === 0) throw fileError(GUEST_IMPORT_EMPTY_MESSAGE);
  if (rows.length > GUEST_IMPORT_MAX_ROWS) throw fileError(GUEST_IMPORT_TOO_MANY_ROWS_MESSAGE);
  return rows;
}
