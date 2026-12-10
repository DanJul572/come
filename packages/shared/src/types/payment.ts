import type { Image } from "../categories/types";
import type { PaymentMethod } from "../payment/constants";

/** API response shapes of the payment endpoints (docs/features/12-pembayaran.md §7). */

export interface PaymentItem {
  id: string;
  /** Rupiah. */
  amount: number;
  /** YYYY-MM-DD */
  paidAt: string;
  method: PaymentMethod;
  note: string | null;
  /** Shown on admin pages only (rule 6). */
  proof: Image | null;
  /** null when the admin no longer exists. */
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/admin/invitations/:id/payments */
export interface PaymentList {
  /** Newest paid_at first. */
  items: PaymentItem[];
  /** Sum of every amount. */
  total: number;
  count: number;
  /** The template's CURRENT price (rule 11); 0 if it has none. */
  templatePrice: number;
}

/** Revenue of one calendar month in WIB, demo invitations excluded (rule 14). */
export interface MonthlyRevenue {
  amount: number;
  count: number;
}
