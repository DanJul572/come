import type { OrderStatus } from "../order/constants";

/** Which payment gateway the API runs with (docs/features/16-pemesanan-online.md rule 12). */
export type PaymentGatewayName = "midtrans" | "mock";

/** POST /api/public/orders */
export interface OrderCreated {
  /** For the order page /pesanan/<token>. */
  token: string;
}

/** GET /api/public/orders/:token: the order page. No admin data. */
export interface PublicOrder {
  code: string;
  status: OrderStatus;
  templateName: string;
  templateSlug: string;
  thumbnailUrl: string;
  amount: number;
  customerName: string;
  /** Normalized, e.g. "6281234567890": "Kirim ke WhatsApp saya". */
  customerPhone: string;
  /** ISO moment: the end of the time to pay. */
  expiresAt: string;
  paidAt: string | null;
  paymentType: string | null;
  gateway: PaymentGatewayName;
  /** midtrans + PENDING: what snap.js needs to open the payment popup. */
  snap: { token: string; clientKey: string; isProduction: boolean } | null;
  /** PAID (and the invitation still exists): the portal link and its PIN (rule 15). */
  access: { portalUrl: string; pin: string } | null;
}

/** One row of GET /api/admin/orders. */
export interface AdminOrderItem {
  id: string;
  code: string;
  createdAt: string;
  status: OrderStatus;
  templateName: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  paymentType: string | null;
  paidAt: string | null;
  expiresAt: string;
  /** The invitation made from it, if any. */
  invitation: { id: string; title: string } | null;
}

export interface AdminOrderPage {
  items: AdminOrderItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** POST /api/portal/:token/publish */
export interface PublishResult {
  publicUrl: string;
  /** ISO moment (23:59:59 WIB), rule 19. */
  endsAt: string;
}
