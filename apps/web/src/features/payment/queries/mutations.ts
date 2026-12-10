import type { PaymentInput } from "@come/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentApi } from "../api/payment.api";
import { paymentKeys } from "./keys";

/**
 * Every change refetches the list (order and total depend on all rows). `onChanged` lets
 * the invitation detail refresh its paymentCount (the "no payment yet" notice, rule 10).
 */
function useRefresh(invitationId: string, onChanged?: () => void) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: paymentKeys.list(invitationId) });
    onChanged?.();
  };
}

export function useCreatePayment(invitationId: string, onChanged?: () => void) {
  const refresh = useRefresh(invitationId, onChanged);
  return useMutation({
    mutationFn: (input: PaymentInput) => paymentApi.create(invitationId, input),
    onSuccess: refresh,
  });
}

export function useUpdatePayment(invitationId: string, id: string, onChanged?: () => void) {
  const refresh = useRefresh(invitationId, onChanged);
  return useMutation({
    mutationFn: (input: PaymentInput) => paymentApi.update(invitationId, id, input),
    onSuccess: refresh,
  });
}

export function useDeletePayment(invitationId: string, id: string, onChanged?: () => void) {
  const refresh = useRefresh(invitationId, onChanged);
  return useMutation({
    mutationFn: () => paymentApi.remove(invitationId, id),
    // 404: another admin deleted it already (rule 12); refresh so the row disappears.
    onSettled: refresh,
  });
}
