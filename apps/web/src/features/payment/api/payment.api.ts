import type { PaymentInput, PaymentItem, PaymentList } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

const base = (invitationId: string) => `/admin/invitations/${encodeURIComponent(invitationId)}/payments`;

/** One function per payment endpoint (docs/features/12-pembayaran.md §7). No React here. */
export const paymentApi = {
  list: (invitationId: string) => apiRequest<PaymentList>(base(invitationId)),
  create: (invitationId: string, input: PaymentInput) =>
    apiRequest<PaymentItem>(base(invitationId), { method: "POST", body: input }),
  update: (invitationId: string, id: string, input: PaymentInput) =>
    apiRequest<PaymentItem>(`${base(invitationId)}/${encodeURIComponent(id)}`, { method: "PUT", body: input }),
  remove: (invitationId: string, id: string) =>
    apiRequest<void>(`${base(invitationId)}/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
