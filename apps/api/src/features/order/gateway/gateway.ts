import type { PaymentGatewayName } from "@come/shared";

/**
 * A payment gateway, as the order feature sees it (docs/features/16-pemesanan-online.md
 * rule 12). Implementations: midtrans.gateway.ts (real or Sandbox) and mock.gateway.ts
 * (development and tests, no account needed).
 */

/** What the gateway says about one order, from a notification or the status API. */
export interface GatewayStatus {
  orderCode: string;
  /** settlement, capture, pending, deny, cancel, expire, failure, refund, partial_refund … */
  transactionStatus: string;
  fraudStatus: string | null;
  /** Whole rupiah. */
  grossAmount: number;
  paymentType: string | null;
  transactionId: string | null;
  settledAt: Date | null;
  /** The gateway's own answer, stored for tracing. */
  raw: unknown;
}

export interface NewTransaction {
  orderCode: string;
  amount: number;
  itemName: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  expiryHours: number;
}

export interface PaymentGateway {
  readonly name: PaymentGatewayName;
  /** For snap.js in the browser; null for the mock. */
  readonly clientKey: string | null;
  readonly isProduction: boolean;
  /** Starts the payment; the snap token opens the popup (null for the mock). */
  createTransaction(transaction: NewTransaction): Promise<{ snapToken: string | null }>;
  /** null = the gateway does not know the order yet (no payment method chosen). */
  getStatus(orderCode: string): Promise<GatewayStatus | null>;
  /** A notification whose signature is right, or null (rule 8). */
  verifyNotification(body: unknown): GatewayStatus | null;
}

/** Rule 9: what a gateway status means for the order. */
export type GatewayOutcome = "paid" | "pending" | "failed" | "cancelled" | "expired" | "refunded";

export function outcomeOf(status: GatewayStatus): GatewayOutcome {
  switch (status.transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      // Card payments only (not offered, rule 6): paid once the fraud check accepts it.
      return status.fraudStatus === "accept" ? "paid" : "pending";
    case "deny":
    case "failure":
      return "failed";
    case "cancel":
      return "cancelled";
    case "expire":
      return "expired";
    case "refund":
    case "partial_refund":
      return "refunded";
    default:
      return "pending";
  }
}
