import { config } from "../../../shared/lib/config";
import type { PaymentGateway } from "./gateway";
import { MidtransGateway } from "./midtrans.gateway";
import { MockGateway } from "./mock.gateway";

export { outcomeOf, type GatewayOutcome, type GatewayStatus, type PaymentGateway } from "./gateway";
export { GatewayError, MidtransGateway, midtransSignature } from "./midtrans.gateway";
export { MockGateway } from "./mock.gateway";

let current: PaymentGateway | null | undefined;

/** The gateway chosen by the environment (config.ts); null = online ordering is off. */
export function getPaymentGateway(): PaymentGateway | null {
  if (current === undefined) {
    if (config.paymentGateway === "midtrans") {
      current = new MidtransGateway({
        serverKey: process.env["MIDTRANS_SERVER_KEY"]!,
        clientKey: process.env["MIDTRANS_CLIENT_KEY"]!,
        isProduction: config.midtransIsProduction,
      });
    } else if (config.paymentGateway === "mock") {
      current = new MockGateway();
    } else {
      current = null;
    }
  }
  return current;
}

/** Tests only: run with another gateway (e.g. Midtrans with a fake fetch). */
export function setPaymentGatewayForTests(gateway: PaymentGateway | null | undefined): void {
  current = gateway;
}
