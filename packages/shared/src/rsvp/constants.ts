/** Limits and messages of the RSVP feature (docs/features/09-rsvp.md §5). */

/** Rule 16. */
export const RSVP_PAGE_SIZE_DEFAULT = 50;
export const RSVP_PAGE_SIZE_MAX = 100;
/** Rule 15: a shorter search is ignored. */
export const RSVP_SEARCH_MIN_LENGTH = 2;

/** Rule 6: submissions per minute per IP + invitation. */
export const RSVP_SUBMITS_PER_MINUTE = 10;
export const RSVP_RATE_LIMITED_MESSAGE = "Terlalu banyak percobaan. Coba lagi dalam 1 menit.";

/** Rule 3: the form is replaced by this text, and the API answers 403 with it. */
export const RSVP_CLOSED_MESSAGE = "Konfirmasi kehadiran sudah ditutup";
/** Rule 2: shown after a free-link RSVP, which cannot be edited. */
export const RSVP_EDIT_HINT = "Jika ingin mengubah jawaban, hubungi pengundang.";
/** Rule 12: the customer cannot delete; shown in the portal. */
export const RSVP_PORTAL_DELETE_HINT = "Ada entri yang tidak dikenal? Hubungi admin untuk menghapusnya.";
export const RSVP_NOT_FOUND_MESSAGE = "RSVP tidak ditemukan";
/** Rule 12: what the service answers a customer who tries to delete. */
export const RSVP_DELETE_FORBIDDEN_MESSAGE = "Hanya admin yang bisa menghapus RSVP";

/**
 * Rule 7: name of the hidden honeypot field. People never see it; simple bots fill every
 * field. A filled honeypot gets a success answer, but nothing is saved.
 */
export const RSVP_HONEYPOT_FIELD = "website";
