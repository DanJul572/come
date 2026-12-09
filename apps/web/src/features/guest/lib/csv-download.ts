import { toCsv, type GuestImportFailure } from "@come/shared";

/**
 * Rule 18: the failed rows of an import as a CSV that can be fixed and imported again
 * (the extra "alasan" column is ignored by the import).
 */
export function failedRowsCsv(failed: readonly GuestImportFailure[]): string {
  return toCsv([["nama", "nomor_hp", "alasan"], ...failed.map((row) => [row.name, row.phone, row.reason])]);
}

export const FAILED_ROWS_FILENAME = "tamu-gagal-import.csv";

/** Saves text as a file from the browser. */
export function downloadTextFile(filename: string, text: string, type = "text/csv;charset=utf-8"): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
