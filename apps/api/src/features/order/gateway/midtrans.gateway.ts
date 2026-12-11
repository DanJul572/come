import { createHash, timingSafeEqual } from "node:crypto";
import type { GatewayStatus, NewTransaction, PaymentGateway } from "./gateway";

/** Payment methods opened in Snap (rule 6): QRIS, virtual accounts, GoPay, ShopeePay. No cards. */
export const MIDTRANS_ENABLED_PAYMENTS = [
  "other_qris",
  "bca_va",
  "bni_va",
  "bri_va",
  "echannel",
  "permata_va",
  "gopay",
  "shopeepay",
] as const;

type Fetch = typeof fetch;

interface MidtransOptions {
  serverKey: string;
  clientKey: string;
  isProduction: boolean;
  /** Replaced in tests. */
  fetch?: Fetch;
}

/** The gateway's error: logged by the order service, shown to the customer as "coba lagi". */
export class GatewayError extends Error {
  constructor(
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

function text(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

/** "2026-12-11 14:20:05" is Jakarta time (WIB, UTC+7). */
function parseWibTime(value: unknown): Date | null {
  const raw = text(value);
  if (!raw) return null;
  const date = new Date(`${raw.replace(" ", "T")}+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A notification or status answer → GatewayStatus; null when it lacks the basics. */
export function parseMidtransStatus(body: unknown): GatewayStatus | null {
  if (typeof body !== "object" || body === null) return null;
  const data = body as Record<string, unknown>;
  const orderCode = text(data["order_id"]);
  const transactionStatus = text(data["transaction_status"]);
  const gross = Number(text(data["gross_amount"]));
  if (!orderCode || !transactionStatus || !Number.isFinite(gross)) return null;
  return {
    orderCode,
    transactionStatus,
    fraudStatus: text(data["fraud_status"]),
    grossAmount: Math.round(gross),
    paymentType: text(data["payment_type"]),
    transactionId: text(data["transaction_id"]),
    settledAt: parseWibTime(data["settlement_time"]) ?? parseWibTime(data["transaction_time"]),
    raw: body,
  };
}

/** Rule 8: SHA512(order_id + status_code + gross_amount + ServerKey), as Midtrans signs it. */
export function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string): string {
  return createHash("sha512").update(`${orderId}${statusCode}${grossAmount}${serverKey}`).digest("hex");
}

/** Midtrans Snap + Status API (https://docs.midtrans.com). Sandbox unless isProduction. */
export class MidtransGateway implements PaymentGateway {
  readonly name = "midtrans" as const;
  readonly clientKey: string;
  readonly isProduction: boolean;
  private readonly serverKey: string;
  private readonly fetch: Fetch;

  constructor(options: MidtransOptions) {
    this.serverKey = options.serverKey;
    this.clientKey = options.clientKey;
    this.isProduction = options.isProduction;
    this.fetch = options.fetch ?? fetch;
  }

  private get snapUrl(): string {
    return this.isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  }

  private statusUrl(orderCode: string): string {
    const host = this.isProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
    return `${host}/v2/${encodeURIComponent(orderCode)}/status`;
  }

  private get headers(): Record<string, string> {
    return {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${this.serverKey}:`).toString("base64")}`,
    };
  }

  async createTransaction(transaction: NewTransaction): Promise<{ snapToken: string | null }> {
    const response = await this.fetch(this.snapUrl, {
      method: "POST",
      headers: this.headers,
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        transaction_details: { order_id: transaction.orderCode, gross_amount: transaction.amount },
        item_details: [
          {
            id: transaction.orderCode,
            price: transaction.amount,
            quantity: 1,
            name: transaction.itemName.slice(0, 50),
          },
        ],
        customer_details: {
          first_name: transaction.customerName.slice(0, 50),
          phone: transaction.customerPhone,
          ...(transaction.customerEmail ? { email: transaction.customerEmail } : {}),
        },
        enabled_payments: MIDTRANS_ENABLED_PAYMENTS,
        expiry: { unit: "hours", duration: transaction.expiryHours },
      }),
    });
    const body = (await response.json().catch(() => null)) as { token?: unknown } | null;
    const token = text(body?.token);
    if (!response.ok || !token) throw new GatewayError(`Midtrans Snap menolak transaksi (${response.status})`, body);
    return { snapToken: token };
  }

  async getStatus(orderCode: string): Promise<GatewayStatus | null> {
    const response = await this.fetch(this.statusUrl(orderCode), {
      headers: this.headers,
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    // Not known yet: the customer has not chosen a payment method.
    if (response.status === 404 || text(body?.["status_code"]) === "404") return null;
    const status = parseMidtransStatus(body);
    if (!response.ok || !status) throw new GatewayError(`Status Midtrans tidak terbaca (${response.status})`, body);
    return status;
  }

  verifyNotification(body: unknown): GatewayStatus | null {
    if (typeof body !== "object" || body === null) return null;
    const data = body as Record<string, unknown>;
    const orderId = text(data["order_id"]);
    const statusCode = text(data["status_code"]);
    const grossAmount = text(data["gross_amount"]);
    const signature = text(data["signature_key"]);
    if (!orderId || !statusCode || !grossAmount || !signature) return null;
    const expected = Buffer.from(midtransSignature(orderId, statusCode, grossAmount, this.serverKey), "utf8");
    const given = Buffer.from(signature, "utf8");
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    return parseMidtransStatus(body);
  }
}
