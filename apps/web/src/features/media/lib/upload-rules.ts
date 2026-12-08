import {
  MEDIA_ACCEPTED_MIME_TYPES,
  MEDIA_FILE_TOO_LARGE_MESSAGE,
  MEDIA_MAX_FILE_BYTES,
  MEDIA_UNSUPPORTED_TYPE_MESSAGE,
} from "@come/shared";

/** For the file input: what the picker offers. */
export const ACCEPT_ATTRIBUTE = MEDIA_ACCEPTED_MIME_TYPES.join(",");

/**
 * Checked in the browser BEFORE uploading (docs/features/05-media.md §8), with the same
 * limits and words as the API. The API checks the real content again.
 */
export function checkImageFile(file: { type: string; size: number }): string | null {
  if (!(MEDIA_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type)) return MEDIA_UNSUPPORTED_TYPE_MESSAGE;
  if (file.size > MEDIA_MAX_FILE_BYTES) return MEDIA_FILE_TOO_LARGE_MESSAGE;
  return null;
}

/**
 * Gallery selection (§8): only as many files as there are free slots, in the order
 * chosen, with a message when some were left out.
 */
export function fitToSlots<T>(files: readonly T[], used: number, max: number): { accepted: T[]; message: string | null } {
  const free = Math.max(0, max - used);
  const accepted = files.slice(0, free);
  if (accepted.length === files.length) return { accepted, message: null };
  if (free === 0) return { accepted, message: `Galeri sudah berisi ${max} foto` };
  return { accepted, message: `Hanya ${free} foto yang ditambahkan, galeri maksimal ${max} foto` };
}
