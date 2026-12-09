import type {
  CreateInvitationInput,
  InvitationDetail,
  SaveInvitationContentInput,
  UpdateInvitationSettingsInput,
} from "@come/shared";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { musicKeys } from "@/features/music";
import { invitationApi } from "../api/invitation.api";
import { recordOwnVersion } from "../lib/own-versions";
import { invitationKeys } from "./keys";

/**
 * After any change: show the returned invitation at once, and refetch the lists
 * (status, title or template may have changed) and the template usage counts.
 */
function storeDetail(queryClient: QueryClient, invitation: InvitationDetail) {
  queryClient.setQueryData(invitationKeys.detail(invitation.id), invitation);
  if (invitation.isDemo) queryClient.setQueryData(invitationKeys.demo(invitation.categoryCode), invitation);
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

/** The version this browser last saw, for changes that do not send one (activation). */
function cachedVersion(queryClient: QueryClient, id: string): string | undefined {
  return queryClient.getQueryData<InvitationDetail>(invitationKeys.detail(id))?.updatedAt;
}

export function useSaveContent(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveInvitationContentInput) => invitationApi.saveContent(id, input),
    onSuccess: (invitation, input) => {
      recordOwnVersion(input.updatedAt, invitation.updatedAt);
      storeDetail(queryClient, invitation);
    },
  });
}

export function useSaveSettings(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateInvitationSettingsInput) => invitationApi.saveSettings(id, input),
    onSuccess: (invitation, input) => {
      recordOwnVersion(input.updatedAt, invitation.updatedAt);
      storeDetail(queryClient, invitation);
      void queryClient.invalidateQueries({ queryKey: invitationKeys.portal(id) }); // slug is part of the link
      void queryClient.invalidateQueries({ queryKey: musicKeys.lists() }); // usedCount of the music list
    },
  });
}

export function useActivateInvitation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => invitationApi.activate(id),
    onMutate: () => ({ previous: cachedVersion(queryClient, id) }),
    onSuccess: (result, _input, context) => {
      if (context.previous) recordOwnVersion(context.previous, result.invitation.updatedAt);
      storeDetail(queryClient, result.invitation);
      void queryClient.invalidateQueries({ queryKey: invitationKeys.portal(id) });
    },
  });
}

export function useDeactivateInvitation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => invitationApi.deactivate(id),
    onMutate: () => ({ previous: cachedVersion(queryClient, id) }),
    onSuccess: (invitation, _input, context) => {
      if (context.previous) recordOwnVersion(context.previous, invitation.updatedAt);
      storeDetail(queryClient, invitation);
    },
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
