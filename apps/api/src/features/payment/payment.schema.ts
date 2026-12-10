// Request schema lives in @come/shared because the payment form validates the same data.
// Re-exported so this feature has one import point.
export { paymentInputSchema } from "@come/shared";
export type { PaymentData } from "@come/shared";
