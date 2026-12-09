/**
 * Phone numbers are stored in one shape so duplicates can be found and wa.me links
 * work: digits only, with the country code, e.g. "6281234567890"
 * (docs/features/08-tamu.md §5 rule 2). Used for guests (fitur 08), the customer of an
 * invitation (fitur 04) and WhatsApp links (fitur 10).
 */

const SEPARATORS = /[\s\-.()]/g;

export const PHONE_MIN_DIGITS = 10;
export const PHONE_MAX_DIGITS = 15;
export const INVALID_PHONE_MESSAGE = "Nomor WA tidak valid. Contoh: 0812-3456-7890";

/**
 * "0812-3456-7890", "+62 812 3456 7890", "812 3456 7890" → "6281234567890".
 * "+60 12-345 6789" (another country) → "60123456789".
 * Returns null when the input cannot be a phone number.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.replace(SEPARATORS, "");
  let digits: string;
  if (compact.startsWith("+")) digits = compact.slice(1);
  else if (compact.startsWith("62")) digits = compact;
  else if (compact.startsWith("0")) digits = `62${compact.slice(1)}`;
  else if (compact.startsWith("8")) digits = `62${compact}`;
  else return null; // without "+" a number starting with any other digit is ambiguous

  if (!/^\d+$/.test(digits)) return null;
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) return null;
  // Indonesian mobile numbers (the only ones WhatsApp is used with here) start with 8.
  if (digits.startsWith("62") && !digits.startsWith("628")) return null;
  return digits;
}

/**
 * Display shape of a normalized number: "6281234567890" → "0812-3456-7890".
 * Numbers of other countries are shown with "+": "60123456789" → "+60123456789".
 */
export function formatPhone(normalized: string): string {
  if (!normalized.startsWith("62")) return `+${normalized}`;
  const local = `0${normalized.slice(2)}`;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/**
 * Search text → the digits to look for in stored numbers (docs/features/08-tamu.md rule 21),
 * or null when the text is not number-like (then only names are searched).
 * "0812-34" → "62812"…, "+62 812" → "62812", "3456" → "3456" (any part of the number).
 */
export function normalizePhoneQuery(query: string): string | null {
  const compact = query.replace(SEPARATORS, "");
  if (!/^\+?\d+$/.test(compact)) return null;
  if (compact.startsWith("+")) return compact.slice(1);
  if (compact.startsWith("0")) return `62${compact.slice(1)}`;
  return compact;
}
