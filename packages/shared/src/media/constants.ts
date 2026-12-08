/**
 * Upload limits and messages of fitur 05 (docs/features/05-media.md §5). Shared so the
 * browser can check a file BEFORE uploading it, with exactly the same rules and words
 * as the API.
 */

/** Rule 2: max size of the ORIGINAL file, before compression. */
export const MEDIA_MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Rule 1. Used for the file input's `accept` and the browser-side check. */
export const MEDIA_ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Rule 3: bigger images could use up the server's memory while being processed. */
export const MEDIA_MAX_PIXELS = 50_000_000;

/** Longest side of the stored WebP. Smaller images are never enlarged. */
export const MEDIA_MAX_DIMENSION = 1600;

/** Size of the link-preview version of the cover photo (rule 6). */
export const MEDIA_OG_WIDTH = 1200;
export const MEDIA_OG_HEIGHT = 630;

/** Max photos in a gallery (fitur 05 rule 3 / section galeri). */
export const GALLERY_MAX_PHOTOS = 10;

/** Rule 7: per admin, per minute. */
export const MEDIA_UPLOADS_PER_MINUTE = 60;

export const MEDIA_FILE_TOO_LARGE_MESSAGE = "Ukuran maksimal 5 MB";
export const MEDIA_UNSUPPORTED_TYPE_MESSAGE = "Format harus JPG, PNG, atau WebP";
export const MEDIA_RESOLUTION_TOO_LARGE_MESSAGE = "Resolusi gambar terlalu besar";
export const MEDIA_FILE_REQUIRED_MESSAGE = "Pilih file gambar";
export const MEDIA_NOT_FOUND_MESSAGE = "Gambar tidak ditemukan, silakan upload ulang";
export const MEDIA_RATE_LIMITED_MESSAGE = "Terlalu banyak upload. Coba lagi sebentar lagi.";
