import { randomInt } from "node:crypto";
import { GUEST_CODE_ALPHABET, GUEST_CODE_LENGTH } from "@come/shared";

/** Rule 4: tries before giving up; with 31^6 codes and ≤ 1,000 guests a second try is already rare. */
const MAX_TRIES = 5;

/** A random guest code, e.g. "k7x2p9". crypto.randomInt, never Math.random. */
export function generateGuestCode(): string {
  let code = "";
  for (let i = 0; i < GUEST_CODE_LENGTH; i++) code += GUEST_CODE_ALPHABET[randomInt(GUEST_CODE_ALPHABET.length)];
  return code;
}

/**
 * A code that is not in `taken` (the invitation's codes, read while holding the lock on the
 * invitation row), added to `taken` so the next call of one import does not repeat it.
 */
export function generateUniqueGuestCode(taken: Set<string>, generate: () => string = generateGuestCode): string {
  for (let i = 0; i < MAX_TRIES; i++) {
    const code = generate();
    if (!taken.has(code)) {
      taken.add(code);
      return code;
    }
  }
  throw new Error(`No free guest code after ${MAX_TRIES} tries`);
}
