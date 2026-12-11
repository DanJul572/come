"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { MediaUploadTarget } from "../api/media.api";

interface MediaUploadScopeValue {
  target: MediaUploadTarget;
  /** Marks one field as busy; returns the function that ends it. */
  beginActivity: () => () => void;
}

const ScopeContext = createContext<MediaUploadScopeValue | null>(null);

/**
 * Wraps a form with image fields (content editor, later the payment form):
 * - every upload inside belongs to `invitationId` (docs/features/05-media.md rule 5), or
 *   goes through the customer portal of `portalToken` (docs/features/15-konten-customer.md);
 * - `onBusyChange` tells the form while an upload is still running, so it can keep its
 *   Save button disabled (§8).
 */
export function MediaUploadScope({
  invitationId,
  portalToken,
  onBusyChange,
  children,
}: ({ invitationId: string; portalToken?: undefined } | { portalToken: string; invitationId?: undefined }) & {
  onBusyChange?: (busy: boolean) => void;
  children: ReactNode;
}) {
  const busyFields = useRef(0);
  const onBusyChangeRef = useRef(onBusyChange);
  onBusyChangeRef.current = onBusyChange;

  const beginActivity = useCallback(() => {
    busyFields.current += 1;
    if (busyFields.current === 1) onBusyChangeRef.current?.(true);
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      busyFields.current -= 1;
      if (busyFields.current === 0) onBusyChangeRef.current?.(false);
    };
  }, []);

  const target = useMemo<MediaUploadTarget>(
    () =>
      portalToken === undefined
        ? { kind: "admin", invitationId: invitationId ?? "" }
        : { kind: "portal", token: portalToken },
    [invitationId, portalToken],
  );
  const value = useMemo(() => ({ target, beginActivity }), [target, beginActivity]);
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

export function useMediaUploadScope(): MediaUploadScopeValue {
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("Image fields must be placed inside <MediaUploadScope>");
  return scope;
}

/** Reports this field as busy to the scope while `busy` is true. */
export function useReportBusy(busy: boolean): void {
  const { beginActivity } = useMediaUploadScope();
  useEffect(() => (busy ? beginActivity() : undefined), [busy, beginActivity]);
}
