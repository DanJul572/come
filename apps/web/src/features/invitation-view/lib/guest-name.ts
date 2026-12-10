import { FREE_GUEST_NAME_MAX, tidyFreeGuestName } from "@come/shared";

/** Longest name accepted from ?to= (docs/features/07-tampilan-undangan.md §5). */
export const GUEST_NAME_MAX = FREE_GUEST_NAME_MAX;

/**
 * The free guest name from ?to=. Next.js gives an array when the parameter appears
 * twice; the first one wins. Spaces are tidied, the length is capped, and an empty
 * value counts as "no name" (tidyFreeGuestName, shared with the "Buat link dengan nama"
 * tool of fitur 10). The result is rendered as plain text by React, so HTML in it is
 * shown, never run.
 */
export function readGuestNameParam(value: string | string[] | undefined): string | null {
  return tidyFreeGuestName(Array.isArray(value) ? value[0] : value);
}
