import type { CreateInvitationInput, InvitationDetail, UpdateInvitationSettingsInput } from "@come/shared";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { invitationApi } from "../api/invitation.api";
import { invitationKeys } from "./keys";

/**
 * After any change: show the returned invitation at once, and refetch the lists
 * (status, title or template may have changed) and the template usage counts.
 */
function storeDetail(queryClient: QueryClient, invitation: InvitationDetail) {
  queryClient.setQueryData(invitationKeys.detail(invitation.id), invitation);
  void queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: ["templates"] });
}

export function useCreateInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateInvitationInput) => invitationApi.create(input),
    onSuccess: (invitation) => storeDetail(queryClient, invitation),
  });
}

export function useSaveSettings(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateInvitationSettingsInput) => invitationApi.saveSettings(id, input),
    onSuccess: (invitation) => {
      storeDetail(queryClient, invitation);
      void queryClient.invalidateQueries({ queryKey: invitationKeys.portal(id) }); // slug is part of the link
    },
  });
}

export function useActivateInvitation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => invitationApi.activate(id),
    onSuccess: (result) => {
      storeDetail(queryClient, result.invitation);
      void queryClient.invalidateQueries({ queryKey: invitationKeys.portal(id) });
    },
  });
}

export function useDeactivateInvitation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => invitationApi.deactivate(id),
    onSuccess: (invitation) => storeDetail(queryClient, invitation),
  });
}

export function useDeleteInvitation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (confirmSlug: string) => invitationApi.remove(id, confirmSlug),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: invitationKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

export type { UpdateInvitationSettingsInput };
