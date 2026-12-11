"use client";

import type {
  PortalContent,
  PortalSettings,
  SaveInvitationContentInput,
  UpdatePortalSettingsInput,
} from "@come/shared";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { recordOwnVersion } from "@/features/invitation";
import { portalApi } from "../api/portal.api";
import { portalKeys } from "./keys";

/** Tab Konten (docs/features/15-konten-customer.md). */
export function usePortalContent(token: string) {
  return useQuery({
    queryKey: portalKeys.content(token),
    queryFn: () => portalApi.content(token),
  });
}

/** Pengaturan: slug, music and RSVP. */
export function usePortalSettings(token: string) {
  return useQuery({
    queryKey: portalKeys.settings(token),
    queryFn: () => portalApi.settings(token),
  });
}

/** Active music (plus the invitation's own): rarely changes while the portal is open. */
export function usePortalMusic(token: string) {
  return useQuery({
    queryKey: portalKeys.music(token),
    queryFn: () => portalApi.music(token),
    staleTime: 5 * 60_000,
  });
}

/**
 * Content and settings share one version (updated_at): after saving one, the other's
 * cached version is old. Refetching it lets its form move on (own save) or report the
 * conflict, like the admin's two tabs. The info holds the title and the link.
 */
function afterSave(queryClient: QueryClient, token: string, other: "content" | "settings") {
  void queryClient.invalidateQueries({ queryKey: portalKeys[other](token) });
  void queryClient.invalidateQueries({ queryKey: portalKeys.info(token) });
}

export function useSavePortalContent(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveInvitationContentInput) => portalApi.saveContent(token, input),
    onSuccess: (content: PortalContent, input) => {
      recordOwnVersion(input.updatedAt, content.updatedAt);
      queryClient.setQueryData(portalKeys.content(token), content);
      afterSave(queryClient, token, "settings");
    },
  });
}

export function useSavePortalSettings(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePortalSettingsInput) => portalApi.saveSettings(token, input),
    onSuccess: (settings: PortalSettings, input) => {
      recordOwnVersion(input.updatedAt, settings.updatedAt);
      queryClient.setQueryData(portalKeys.settings(token), settings);
      afterSave(queryClient, token, "content");
    },
  });
}
