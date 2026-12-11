/**
 * Customer portal (docs/features/11-portal-customer.md §5). Shared by the API (rules) and
 * the web (PIN form, messages), so both say the same thing.
 */

export const PORTAL_PIN_LENGTH = 6;

/** Rule 3: failures per invitation + IP before the lock, the lock, and the counting window. */
export const PORTAL_MAX_FAILED_ATTEMPTS = 5;
export const PORTAL_LOCK_MS = 15 * 60 * 1000;
export const PORTAL_FAILURE_WINDOW_MS = 15 * 60 * 1000;

/** Rule 4: failures of one invitation across all IPs before its login closes for an hour. */
export const PORTAL_MAX_FAILED_ATTEMPTS_ALL_IPS = 50;
export const PORTAL_ALL_IPS_WINDOW_MS = 60 * 60 * 1000;
export const PORTAL_ALL_IPS_LOCK_MS = 60 * 60 * 1000;

/** Rule 7: 30 days since the portal was last used; the cookie is renewed at most once a day. */
export const PORTAL_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
export const PORTAL_SESSION_RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

export const PORTAL_TITLE = "Halaman Kelola Undangan";
export const PORTAL_CLOSED_MESSAGE = "Halaman kelola sedang tidak tersedia. Hubungi admin.";
export const PORTAL_NOT_FOUND_MESSAGE = "Halaman kelola tidak ditemukan. Periksa kembali link dari admin.";
export const PORTAL_PIN_FORMAT_MESSAGE = `PIN berupa ${PORTAL_PIN_LENGTH} digit angka`;
export const PORTAL_SESSION_ENDED_MESSAGE = "Sesi berakhir. Masukkan PIN lagi.";
export const PORTAL_LOGIN_REQUIRED_MESSAGE = "Masukkan PIN untuk membuka halaman kelola";
export const PORTAL_LOCKED_MESSAGE = "Terlalu banyak percobaan. Coba lagi nanti.";
export const PORTAL_LOCKED_ALL_IPS_MESSAGE = "Terlalu banyak percobaan. Coba lagi nanti atau hubungi admin.";
export const PORTAL_FORGOT_PIN_MESSAGE = "Lupa PIN? Hubungi admin.";
export const PORTAL_READ_ONLY_BANNER = "Undangan sudah berakhir. Data hanya bisa dilihat.";
export const PORTAL_NOT_ACTIVATED_MESSAGE = "Undangan belum pernah diaktifkan, jadi belum punya halaman kelola.";

export function portalInvalidPinMessage(remainingAttempts: number): string {
  return `PIN salah, sisa ${remainingAttempts} percobaan.`;
}

// ---- Content by the customer (docs/features/15-konten-customer.md) ----

/** Rule 6: images uploaded for one invitation (orphans not yet cleaned up included). */
export const PORTAL_MEDIA_QUOTA = 100;
export const PORTAL_MEDIA_QUOTA_MESSAGE = `Batas ${PORTAL_MEDIA_QUOTA} foto tercapai. Hapus foto yang tidak dipakai lalu tunggu pembersihan harian, atau hubungi admin.`;
export const PORTAL_READ_ONLY_MESSAGE = "Undangan sudah berakhir. Isi undangan hanya bisa dilihat.";
/** 409 EDIT_CONFLICT seen by the customer: the admin (or another device) saved first. */
export const PORTAL_EDIT_CONFLICT_MESSAGE = "Undangan baru saja diubah. Muat ulang untuk melihat perubahan terbaru.";
