import type { EffectiveStatus } from "../invitation/status";

/** API response shape of GET /api/admin/dashboard/summary (docs/features/13-dashboard-admin.md §7). */

/** Most rows of "Akan berakhir" (rule 7); the rest is only counted. */
export const DASHBOARD_ENDING_SOON_LIMIT = 50;
/** Most rows of "Draf terbaru" (rule 12) and "Belum ada catatan pembayaran" (rule 11). */
export const DASHBOARD_SHORT_LIST_LIMIT = 5;
/** "Akan berakhir" runs until the end of this day after today, in WIB (rule 6). */
export const DASHBOARD_ENDING_SOON_DAYS = 7;
/** "Sudah bayar, belum terbit": paid online at least this many days ago (fitur 16 rule 23). */
export const DASHBOARD_PAID_NOT_PUBLISHED_DAYS = 7;

/** An AKTIF invitation that ends within 7 days (rules 6–9). */
export interface EndingSoonItem {
  id: string;
  /** "" while the content has no names yet. */
  title: string;
  slug: string;
  customerName: string | null;
  /** Normalized (6281234567890), for the WhatsApp reminder. */
  customerPhone: string | null;
  endsAt: string;
}

/** A DRAF invitation, most recently changed first (rules 12–13). */
export interface RecentDraftItem {
  id: string;
  title: string;
  customerName: string | null;
  updatedAt: string;
}

/** Activated once, but no payment recorded (rules 10–11, fitur 12 rule 10). */
export interface UnpaidItem {
  id: string;
  title: string;
  customerName: string | null;
  status: EffectiveStatus;
  activatedAt: string;
}

/** Bought online, paid more than a week ago, still not published (fitur 16 rule 23). */
export interface PaidNotPublishedItem {
  id: string;
  title: string;
  customerName: string | null;
  customerPhone: string | null;
  paidAt: string;
}

export interface DashboardSummary {
  /** Same filter as the invitation list, demo excluded (rule 4). */
  statusCounts: Record<EffectiveStatus, number>;
  /** Payments of the current WIB month (rule 5). month is 1–12. */
  revenueThisMonth: { year: number; month: number; amount: number; count: number };
  /** items: at most DASHBOARD_ENDING_SOON_LIMIT; total: all of them. */
  endingSoon: { items: EndingSoonItem[]; total: number };
  /** At most DASHBOARD_SHORT_LIST_LIMIT. "Lihat semua draf (N)" uses statusCounts.DRAF. */
  recentDrafts: RecentDraftItem[];
  /** items: at most DASHBOARD_SHORT_LIST_LIMIT; total: all of them. */
  unpaidActivated: { items: UnpaidItem[]; total: number };
  /** items: at most DASHBOARD_SHORT_LIST_LIMIT; total: all of them. */
  paidNotPublished: { items: PaidNotPublishedItem[]; total: number };
  /** Today in WIB (YYYY-MM-DD), so "N hari lagi/lalu" does not depend on the device clock (rule 3). */
  today: string;
}
