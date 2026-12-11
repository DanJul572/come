import { addDays } from "../lib/date";

/** Online orders (docs/features/16-pemesanan-online.md §5). */

export const ORDER_STATUSES = ["PENDING", "PAID", "EXPIRED", "FAILED", "CANCELLED", "REFUNDED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Menunggu bayar",
  PAID: "Lunas",
  EXPIRED: "Kedaluwarsa",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
  REFUNDED: "Dikembalikan",
};

/** Rule 5: time to pay. */
export const ORDER_PAYMENT_WINDOW_HOURS = 24;
/** Rule 11: the order page asks the gateway at most this often per order. */
export const ORDER_CHECK_INTERVAL_MS = 10_000;
/** Rule 2: new orders per IP per hour. */
export const ORDER_LIMIT_PER_HOUR = 10;
export const ORDER_CUSTOMER_NAME_MAX = 100;
export const ORDER_CUSTOMER_EMAIL_MAX = 150;
export const ORDER_PAGE_SIZE_DEFAULT = 20;
export const ORDER_PAGE_SIZE_MAX = 100;

/** Rule 19: an online invitation runs until 30 days after the event, at most 12 months after payment. */
export const ONLINE_DAYS_AFTER_EVENT = 30;
export const ONLINE_MAX_MONTHS_AFTER_PAYMENT = 12;

export const ORDER_NOT_FOUND_MESSAGE = "Pesanan tidak ditemukan";
export const ORDER_TEMPLATE_UNAVAILABLE_MESSAGE = "Template ini tidak tersedia untuk dipesan";
export const ORDER_AGREE_REQUIRED_MESSAGE = "Setujui Syarat & Ketentuan untuk melanjutkan";
export const ORDER_RATE_LIMITED_MESSAGE = "Terlalu banyak pesanan dari jaringan ini. Coba lagi nanti.";
export const ORDER_ONLINE_DISABLED_MESSAGE = "Pemesanan online belum tersedia. Silakan pesan lewat WhatsApp.";
export const ORDER_NOT_PENDING_MESSAGE = "Pesanan ini sudah tidak menunggu pembayaran";
export const ONLINE_PAYMENT_LOCKED_MESSAGE = "Pembayaran online dicatat otomatis dan tidak bisa diubah atau dihapus";
export const PUBLISH_EVENT_PASSED_MESSAGE =
  "Tanggal acara sudah lewat lebih dari 30 hari, jadi undangan tidak bisa diterbitkan. Periksa tanggal acara atau hubungi admin.";
export const PUBLISH_FAILED_MESSAGE = "Undangan belum bisa diterbitkan. Lengkapi isian yang ditandai.";
export const PORTAL_PREPARING_BANNER = "Undangan belum terbit. Lengkapi isinya, lalu tekan Terbitkan.";
export const PORTAL_PREPARING_MESSAGE = "Undangan belum terbit. Fitur ini aktif setelah undangan diterbitkan.";

/** "2026-01-31" + 12 → "2027-01-31"; a day that does not exist moves back (Feb 29 → Feb 28). */
export function addMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

/**
 * Rule 19: the last day (WIB) of an online invitation, set on its first publish:
 * min(event + 30 days, payment + 12 months). Without an event date: payment + 12 months.
 */
export function onlineEndsAtDay(eventDate: string | null, paidDay: string): string {
  const byPayment = addMonths(paidDay, ONLINE_MAX_MONTHS_AFTER_PAYMENT);
  if (!eventDate) return byPayment;
  const byEvent = addDays(eventDate, ONLINE_DAYS_AFTER_EVENT);
  return byEvent < byPayment ? byEvent : byPayment;
}
