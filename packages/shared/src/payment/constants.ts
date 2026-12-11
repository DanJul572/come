/** Rules of payment records: docs/features/12-pembayaran.md §5. */

export const PAYMENT_METHODS = ["TRANSFER", "TUNAI", "LAINNYA"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/**
 * Methods a STORED payment can have: the admin's, plus ONLINE, recorded by the system when
 * an online order is paid (docs/features/16-pemesanan-online.md rule 14) and never editable.
 */
export const RECORDED_PAYMENT_METHODS = [...PAYMENT_METHODS, "ONLINE"] as const;
export type RecordedPaymentMethod = (typeof RECORDED_PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<RecordedPaymentMethod, string> = {
  TRANSFER: "Transfer",
  TUNAI: "Tunai",
  LAINNYA: "Lainnya",
  ONLINE: "Online (Midtrans)",
};

/** Rule 2. */
export const PAYMENT_AMOUNT_MAX = 100_000_000;
/** Rule 3: only to catch a mistyped year. */
export const PAYMENT_PAID_AT_MIN = "2020-01-01";
/** Rule 5. */
export const PAYMENT_NOTE_MAX_LENGTH = 500;

export const PAYMENT_NOT_FOUND_MESSAGE = "Catatan pembayaran tidak ditemukan";
export const PAYMENT_AMOUNT_REQUIRED_MESSAGE = "Nominal wajib diisi";
export const PAYMENT_AMOUNT_MIN_MESSAGE = "Nominal harus lebih dari 0";
export const PAYMENT_AMOUNT_MAX_MESSAGE = "Nominal maksimal Rp100.000.000";
export const PAYMENT_PAID_AT_FUTURE_MESSAGE = "Tanggal bayar tidak boleh di masa depan";
export const PAYMENT_PAID_AT_TOO_EARLY_MESSAGE = "Tanggal bayar paling awal 1 Januari 2020";
