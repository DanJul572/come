import { GUEST_IMPORT_MAX_BYTES, GUEST_IMPORT_NOT_CSV_MESSAGE, GUEST_IMPORT_TOO_LARGE_MESSAGE } from "@come/shared";

/** Rule 10: the browser only checks the extension and the size; the API reads the content. */
export function getCsvFileError(file: { name: string; size: number }): string | null {
  if (!/\.csv$/i.test(file.name)) return GUEST_IMPORT_NOT_CSV_MESSAGE;
  if (file.size > GUEST_IMPORT_MAX_BYTES) return GUEST_IMPORT_TOO_LARGE_MESSAGE;
  return null;
}
