/** Longest name accepted from ?to= (docs/features/07-tampilan-undangan.md §5). */
export const GUEST_NAME_MAX = 100;

/**
 * The free guest name from ?to=. Next.js gives an array when the parameter appears
 * twice; the first one wins. Spaces are tidied, the length is capped, and an empty
 * value counts as "no name". The result is rendered as plain text by React, so HTML
 * in it is shown, never run.
 */
export function readGuestNameParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const name = raw?.replace(/\s+/g, " ").trim().slice(0, GUEST_NAME_MAX).trim();
  return name ? name : null;
}
