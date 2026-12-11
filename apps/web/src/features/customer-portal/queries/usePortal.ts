"use client";

import type { PortalInfo } from "@come/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isApiError } from "@/shared/lib/http";
import { portalApi } from "../api/portal.api";
import { belongsToPortal, portalKeys } from "./keys";

/**
 * What GET /api/portal/:token says: the customer is in (200), needs the PIN (401), the
 * portal is closed (403 PORTAL_CLOSED) or the link does not exist (404).
 */
export type PortalAccess =
  | { state: "open"; info: PortalInfo }
  | { state: "pin" }
  | { state: "closed" }
  | { state: "missing" };

async function fetchPortalAccess(token: string): Promise<PortalAccess> {
  try {
    return { state: "open", info: await portalApi.info(token) };
  } catch (error) {
    // Expected answers are data, not errors: a query that has only ever failed goes back
    // to "pending" when it is fetched again (on window focus), which would remount the PIN
    // form and wipe "PIN salah", the lock message and the digits typed so far.
    if (isApiError(error, 401)) return { state: "pin" };
    if (isApiError(error, 404)) return { state: "missing" };
    if (isApiError(error) && error.code === "PORTAL_CLOSED") return { state: "closed" };
    throw error;
  }
}

/**
 * The portal's own data and whether the customer is in. Always checked again when the
 * window gets focus back, so a status change shows without a reload (rule C2).
 */
export function usePortalAccess(token: string) {
  return useQuery({
    queryKey: portalKeys.info(token),
    queryFn: () => fetchPortalAccess(token),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export function usePortalLogin(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pin: string) => portalApi.login(token, pin),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: portalKeys.info(token) }),
  });
}

/** Forgets everything of this portal in this tab, then shows the PIN form again. */
export function usePortalLogout(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => portalApi.logout(token),
    onSettled: async () => {
      queryClient.removeQueries({
        predicate: (query) => belongsToPortal(query.queryKey, token) && query.queryKey[2] !== "info",
      });
      await queryClient.resetQueries({ queryKey: portalKeys.info(token) });
    },
  });
}

/**
 * "Terbitkan" (fitur 16 rule 18). Everything of this portal is fetched again afterwards:
 * the status, the end date and the editors' base version all changed.
 */
export function usePortalPublish(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => portalApi.publish(token),
    onSuccess: () => queryClient.invalidateQueries({ predicate: (query) => belongsToPortal(query.queryKey, token) }),
  });
}
