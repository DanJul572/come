/**
 * Queue of the gallery uploads (docs/features/05-media.md §8): at most 3 at a time,
 * results added to the gallery in the order the files were CHOSEN (not the order they
 * finish), and a failed file does not hold back the others. Pure functions, so the
 * component only stores the list and these decide what happens.
 */

export const MAX_PARALLEL_UPLOADS = 3;

export type UploadStatus = "waiting" | "uploading" | "done" | "error";

export interface QueueItem<TResult> {
  key: string;
  status: UploadStatus;
  result?: TResult;
}

/** Keys of waiting items that may start now. */
export function itemsToStart<T>(items: readonly QueueItem<T>[], limit = MAX_PARALLEL_UPLOADS): string[] {
  const running = items.filter((item) => item.status === "uploading").length;
  return items
    .filter((item) => item.status === "waiting")
    .slice(0, Math.max(0, limit - running))
    .map((item) => item.key);
}

/**
 * Finished uploads that can be added now: every "done" item before the first item that
 * is still waiting or uploading. They leave the queue; failed items stay (to show their
 * error) but never block the ones after them.
 */
export function takeFinished<T, I extends QueueItem<T>>(items: readonly I[]): { finished: T[]; rest: I[] } {
  const finished: T[] = [];
  const rest: I[] = [];
  let blocked = false;
  for (const item of items) {
    if (item.status === "waiting" || item.status === "uploading") blocked = true;
    if (!blocked && item.status === "done" && item.result !== undefined) finished.push(item.result);
    else rest.push(item);
  }
  return { finished, rest };
}

/** Items still being worked on (they keep the Save button disabled). */
export function isBusy<T>(items: readonly QueueItem<T>[]): boolean {
  return items.some((item) => item.status === "waiting" || item.status === "uploading");
}
