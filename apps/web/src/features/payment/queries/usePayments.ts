import { useQuery } from "@tanstack/react-query";
import { paymentApi } from "../api/payment.api";
import { paymentKeys } from "./keys";

/** Every payment of one invitation, the total and the template price (no paging, §7). */
export function usePayments(invitationId: string) {
  return useQuery({ queryKey: paymentKeys.list(invitationId), queryFn: () => paymentApi.list(invitationId) });
}
