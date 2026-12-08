/**
 * Versions (`updatedAt`) of invitations that THIS browser tab produced, each with the
 * version it replaced. The Konten and Pengaturan forms each remember the version
 * their values came from and send it when saving (rule 26).
 *
 * When the invitation changes on the server while a form has unsaved edits, the form
 * keeps its old version, so saving fails with EDIT_CONFLICT instead of silently
 * overwriting someone else's change. The exception: if the change was made by this
 * tab from exactly that version (e.g. saving Konten while Pengaturan has edits), the
 * other form may move to the new version, because nobody else changed anything.
 */
const previousOf = new Map<string, string>();

export function recordOwnVersion(previous: string, next: string): void {
  if (previous !== next) previousOf.set(next, previous);
}

/** true when `latest` was reached from `base` only through this tab's own saves. */
export function followsOwnSaves(base: string, latest: string): boolean {
  let current: string | undefined = latest;
  // The chain is short (one step per save); the limit only guards against a cycle.
  for (let steps = 0; current !== undefined && steps < 1000; steps++) {
    if (current === base) return true;
    current = previousOf.get(current);
  }
  return false;
}

/** For tests. */
export function clearOwnVersions(): void {
  previousOf.clear();
}
