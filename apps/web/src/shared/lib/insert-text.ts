/**
 * Replaces the selected part of `value` (or inserts at the cursor when nothing is
 * selected) with `text`, and returns where the cursor should go: right after it.
 */
export function insertAtSelection(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  text: string,
): { value: string; cursor: number } {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  return { value: value.slice(0, start) + text + value.slice(end), cursor: start + text.length };
}
