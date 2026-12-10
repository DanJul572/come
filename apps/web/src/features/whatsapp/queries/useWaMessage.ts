import type { UpdateWaMessageInput, WaMessageDetail } from "@come/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { whatsappApi, type WhatsappScope } from "../api/whatsapp.api";
import { whatsappKeys } from "./keys";

export function useWaMessage(scope: WhatsappScope) {
  return useQuery({ queryKey: whatsappKeys.message(scope), queryFn: () => whatsappApi.getMessage(scope) });
}

/** The responses are the new message state: put them in the cache instead of fetching again. */
function useStoreMessage(scope: WhatsappScope) {
  const queryClient = useQueryClient();
  return (detail: WaMessageDetail) => queryClient.setQueryData(whatsappKeys.message(scope), detail);
}

export function useSaveWaMessage(scope: WhatsappScope) {
  const store = useStoreMessage(scope);
  return useMutation({
    mutationFn: (input: UpdateWaMessageInput) => whatsappApi.saveMessage(scope, input),
    onSuccess: store,
  });
}

export function useResetWaMessage(scope: WhatsappScope) {
  const store = useStoreMessage(scope);
  return useMutation({ mutationFn: () => whatsappApi.resetMessage(scope), onSuccess: store });
}

/** After the content is saved the title or date may have changed: fetch them again. */
export function useRefreshWaMessage(scope: WhatsappScope) {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: whatsappKeys.message(scope) }),
    [queryClient, scope],
  );
}
