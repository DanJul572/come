import type { SimulateOrderInput } from "@come/shared";
import type { GatewayStatus, NewTransaction, PaymentGateway } from "./gateway";

const TRANSACTION_STATUS: Record<SimulateOrderInput["result"], string> = {
  paid: "settlement",
  failed: "deny",
  expired: "expire",
};

/**
 * Simulated gateway for development and tests (rule 12): no account, no network. The
 * order page shows "Simulasikan lunas / gagal / kedaluwarsa", which records a status here
 * and runs the same processing as a real notification. Refused in production (config.ts).
 */
export class MockGateway implements PaymentGateway {
  readonly name = "mock" as const;
  readonly clientKey = null;
  readonly isProduction = false;
  private readonly statuses = new Map<string, GatewayStatus>();
  private readonly amounts = new Map<string, number>();

  async createTransaction(transaction: NewTransaction): Promise<{ snapToken: string | null }> {
    this.amounts.set(transaction.orderCode, transaction.amount);
    return { snapToken: null };
  }

  async getStatus(orderCode: string): Promise<GatewayStatus | null> {
    return this.statuses.get(orderCode) ?? null;
  }

  /** The mock has no webhook. */
  verifyNotification(): GatewayStatus | null {
    return null;
  }

  /** What "Simulasikan …" records; the amount is the order's own unless a test overrides it. */
  simulate(
    orderCode: string,
    result: SimulateOrderInput["result"],
    amount: number,
    now: Date = new Date(),
  ): GatewayStatus {
    const status: GatewayStatus = {
      orderCode,
      transactionStatus: TRANSACTION_STATUS[result],
      fraudStatus: result === "paid" ? "accept" : null,
      grossAmount: amount,
      paymentType: "simulasi",
      transactionId: `mock-${orderCode}`,
      settledAt: result === "paid" ? now : null,
      raw: { simulated: result },
    };
    this.statuses.set(orderCode, status);
    return status;
  }
}
