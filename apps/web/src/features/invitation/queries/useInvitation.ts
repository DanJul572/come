import { useQuery } from "@tanstack/react-query";
import { invitationApi } from "../api/invitation.api";
import { invitationKeys } from "./keys";

/** Detail of one invitation. An unknown id fails with ApiError 404 (not retried, see QueryProvider). */
export function useInvitation(id: string) {
  return useQuery({ queryKey: invitationKeys.detail(id), queryFn: () => invitationApi.get(id) });
}

/** Preview link, portal link and PIN (tab "Akses Customer"). */
export function usePortalAccess(id: string, enabled = true) {
  return useQuery({ queryKey: invitationKeys.portal(id), queryFn: () => invitationApi.portalAccess(id), enabled });
}

/** The demo invitation of a category (rule 24). An unknown category fails with ApiError 404. */
export function useDemoInvitation(categoryCode: string) {
  return useQuery({ queryKey: invitationKeys.demo(categoryCode), queryFn: () => invitationApi.demo(categoryCode) });
}
