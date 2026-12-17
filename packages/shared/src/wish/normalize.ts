/**
 * docs/features/17-ucapan.md rule 4: the text of a wish as it is stored and counted.
 * Spaces at the start and the end go, Windows and old Mac line breaks become "\n", and
 * three or more line breaks in a row become two (one empty line). Spaces inside a line
 * and single empty lines stay, so the guest's own layout is kept.
 */
export function normalizeWishMessage(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    // A line holding only spaces counts as empty.
    .replace(/\n(?:[ \t]*\n){2,}/g, "\n\n")
    .trim();
}
