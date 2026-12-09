/**
 * Code of a registered guest, used in the personal link domain.com/<slug>?g=<code>
 * (docs/features/08-tamu.md rule 4): 6 characters without look-alikes (0/o, 1/l/i).
 */
export const GUEST_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const GUEST_CODE_LENGTH = 6;

const GUEST_CODE_PATTERN = new RegExp(`^[${GUEST_CODE_ALPHABET}]{${GUEST_CODE_LENGTH}}$`);

/**
 * true when `code` COULD be a guest code. A value that cannot be one is treated as "no
 * code" without asking the database (docs/features/07-tampilan-undangan.md §5).
 */
export function isGuestCodeFormat(code: string): boolean {
  return GUEST_CODE_PATTERN.test(code);
}
