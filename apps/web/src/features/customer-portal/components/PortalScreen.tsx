"use client";

import {
  PORTAL_CLOSED_MESSAGE,
  PORTAL_NOT_FOUND_MESSAGE,
  PORTAL_PREPARING_BANNER,
  PORTAL_READ_ONLY_BANNER,
  PORTAL_TITLE,
  type PortalInfo,
} from "@come/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GuestManager, useLatestGuest, type GuestScope } from "@/features/guest";
import { PublicLinkTools, WaMessageEditor } from "@/features/whatsapp";
import { useBeforeUnload } from "@/shared/hooks/useBeforeUnload";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { LoadError } from "@/shared/ui/load-error";
import { belongsToPortal, portalKeys } from "../queries/keys";
import { usePortalAccess, usePortalLogout } from "../queries/usePortal";
import { PinForm } from "./PinForm";
import { PortalCard } from "./PortalCard";
import { PortalHeader } from "./PortalHeader";
import { PortalAttendanceTab } from "./PortalAttendanceTab";
import { PortalContentTab } from "./PortalContentTab";
import { PortalSettingsTab } from "./PortalSettingsTab";
import { ALL_TABS, PREPARING_TABS, PortalTabs, isPortalPanel, type PortalPanelKey } from "./PortalTabs";
import { PublishDialog } from "./PublishDialog";

/**
 * /kelola/<token> (docs/features/11-portal-customer.md §4.2, §8): decides between the
 * PIN form, "not available", "not found" and the portal itself, from GET /api/portal/:token.
 */
export function PortalScreen({ token, initialTab }: { token: string; initialTab: string | undefined }) {
  const access = usePortalAccess(token);
  const [sessionEnded, setSessionEnded] = useState(false);
  const markSessionEnded = useCallback(() => setSessionEnded(true), []);
  useSessionWatch(token, markSessionEnded);
  const isOpen = access.data?.state === "open";
  // In again: a later logout must not say "Sesi berakhir".
  useEffect(() => {
    if (isOpen) setSessionEnded(false);
  }, [isOpen]);

  if (access.isPending) {
    return (
      <PortalCard title={PORTAL_TITLE}>
        <p className="text-center text-sm text-muted-foreground">Memuat…</p>
      </PortalCard>
    );
  }
  if (access.isError) {
    return (
      <PortalCard title={PORTAL_TITLE}>
        <LoadError message={access.error.message} onRetry={() => void access.refetch()} />
      </PortalCard>
    );
  }
  const data = access.data;
  switch (data.state) {
    case "pin":
      return <PinForm token={token} sessionEnded={sessionEnded} />;
    case "missing":
      return <PortalCard title={PORTAL_TITLE} description={PORTAL_NOT_FOUND_MESSAGE} />;
    case "closed":
      return <PortalCard title={PORTAL_TITLE} description={PORTAL_CLOSED_MESSAGE} />;
    case "open":
      return <Portal token={token} info={data.info} initialTab={isPortalPanel(initialTab) ? initialTab : "konten"} />;
  }
}

const SESSION_ERROR_CODES = new Set(["UNAUTHENTICATED", "PORTAL_CLOSED", "FORBIDDEN"]);

/**
 * Any portal request that comes back 401 (a new PIN, 30 days unused) or 403 (closed,
 * or ended while open) makes the portal check its info again: the screen then follows
 * by itself (rule C2). The info query itself is left out, or a 401 would loop.
 */
function useSessionWatch(token: string, onSessionEnded: () => void) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const react = (error: unknown) => {
      // A wrong PIN (INVALID_PIN) or a lock (LOCKED) belongs to the PIN form, not here.
      if (!isApiError(error) || !SESSION_ERROR_CODES.has(error.code)) return;
      if (error.code === "UNAUTHENTICATED") {
        onSessionEnded();
        queryClient.removeQueries({
          predicate: (query) => belongsToPortal(query.queryKey, token) && query.queryKey[2] !== "info",
        });
      }
      void queryClient.invalidateQueries({ queryKey: portalKeys.info(token) });
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "error") return;
      if (!belongsToPortal(event.query.queryKey, token) || event.query.queryKey[2] === "info") return;
      react(event.action.error);
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "error") return;
      react(event.action.error);
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, token, onSessionEnded]);
}

interface PortalProps {
  token: string;
  info: PortalInfo;
  initialTab: PortalPanelKey;
}

function Portal({ token, info, initialTab }: PortalProps) {
  // Preparing a paid online order (fitur 16 rule 17): Konten and Tamu only, until published.
  const tabs = info.preparing ? PREPARING_TABS : ALL_TABS;
  const allowed = (key: PortalPanelKey) => key === "pengaturan" || tabs.includes(key);
  // The portal only renders in the browser (after GET /api/portal/:token), so the URL can be
  // read here: after Keluar and a new login the tab is still the one in the address bar.
  const [tab, setTab] = useState<PortalPanelKey>(() => {
    const fromUrl = new URL(window.location.href).searchParams.get("tab");
    const wanted = isPortalPanel(fromUrl) ? fromUrl : initialTab;
    return allowed(wanted) ? wanted : "konten";
  });
  // Konten and Pengaturan load when first opened, then stay mounted (hidden) like Pesan WA,
  // so switching tabs keeps unsaved edits.
  const [visited, setVisited] = useState<ReadonlySet<PortalPanelKey>>(() => new Set([tab]));
  const [waDirty, setWaDirty] = useState(false);
  const [contentDirty, setContentDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const anyDirty = waDirty || contentDirty || settingsDirty;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [contentCheck, setContentCheck] = useState(0);
  const logout = usePortalLogout(token);
  const scope = useMemo<GuestScope>(() => ({ kind: "portal", token }), [token]);
  const active = info.effectiveStatus === "AKTIF";
  useBeforeUnload(anyDirty);
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);

  // --portal-top: the sticky header's height (a long title wraps; the tabs join it from 768 px),
  // so "back to the filters" stops below it instead of under it.
  useEffect(() => {
    const element = header.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      root.current?.style.setProperty("--portal-top", `${Math.ceil(element.getBoundingClientRect().height)}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const changeTab = useCallback((next: PortalPanelKey) => {
    setTab(next);
    setVisited((previous) => (previous.has(next) ? previous : new Set([...previous, next])));
    // In the URL, so a reload stays on the same tab; replaced, so Back leaves the portal.
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    // The Konfirmasi | Ucapan choice belongs to the Kehadiran tab only.
    if (next !== "kehadiran") url.searchParams.delete("view");
    window.history.replaceState(window.history.state, "", url);
    window.scrollTo({ top: 0 });
  }, []);
  const openWaMessage = useCallback(() => changeTab("pesan"), [changeTab]);
  const openSettings = useCallback(() => changeTab("pengaturan"), [changeTab]);
  const openGuests = useCallback(() => changeTab("tamu"), [changeTab]);
  const showContentErrors = useCallback(() => {
    changeTab("konten");
    setContentCheck((count) => count + 1);
  }, [changeTab]);
  const dirty = useMemo(() => {
    const keys = new Set<PortalPanelKey>();
    if (contentDirty) keys.add("konten");
    if (waDirty) keys.add("pesan");
    return keys;
  }, [contentDirty, waDirty]);

  function requestLogout() {
    if (anyDirty) setConfirmLogout(true);
    else logout.mutate();
  }

  return (
    // --portal-bottom: room for the tab bar on phones; sticky bars and the + button sit above it.
    <div ref={root} className="min-h-dvh bg-muted/30 [--portal-bottom:calc(4rem+env(safe-area-inset-bottom))] md:[--portal-bottom:0px]">
      <header ref={header} className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4">
          <PortalHeader
            info={info}
            onOpenSettings={openSettings}
            settingsDirty={settingsDirty}
            onLogout={requestLogout}
            onPublish={() => setPublishOpen(true)}
          />
          <PortalTabs tabs={tabs} active={tab} onChange={changeTab} dirty={dirty} variant="top" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 pb-[calc(var(--portal-bottom)+1.5rem)]">
        {info.readOnly ? <Alert variant="warning">{PORTAL_READ_ONLY_BANNER}</Alert> : null}
        {info.preparing ? <Alert variant="warning">{PORTAL_PREPARING_BANNER}</Alert> : null}

        {visited.has("konten") ? (
          <section role="tabpanel" id="portal-panel-konten" aria-label="Konten" hidden={tab !== "konten"}>
            <PortalContentTab token={token} fullCheckRequest={contentCheck} onDirtyChange={setContentDirty} />
          </section>
        ) : null}
        {visited.has("pengaturan") ? (
          <section role="tabpanel" id="portal-panel-pengaturan" aria-label="Pengaturan" hidden={tab !== "pengaturan"}>
            <h2 className="mb-3 text-lg font-semibold">Pengaturan</h2>
            <PortalSettingsTab token={token} onDirtyChange={setSettingsDirty} />
          </section>
        ) : null}
        {tab === "tamu" ? (
          <section role="tabpanel" id="portal-panel-tamu" aria-label="Tamu">
            <GuestManager
              scope={scope}
              readOnly={info.readOnly}
              invitationActive={active}
              onOpenWaMessage={info.preparing ? undefined : openWaMessage}
              floatingAdd
            />
          </section>
        ) : null}
        {/* Stays mounted while hidden: switching tabs keeps an unsaved message. */}
        {info.preparing ? null : (
          <section role="tabpanel" id="portal-panel-pesan" aria-label="Pesan WA" hidden={tab !== "pesan"}>
            <WaMessagePanel scope={scope} info={info} onDirtyChange={setWaDirty} />
          </section>
        )}
        {tab === "kehadiran" ? (
          <section role="tabpanel" id="portal-panel-kehadiran" aria-label="Kehadiran">
            <PortalAttendanceTab scope={{ kind: "portal", token }} readOnly={info.readOnly} />
          </section>
        ) : null}
      </main>

      <PortalTabs tabs={tabs} active={tab} onChange={changeTab} dirty={dirty} variant="bottom" />

      <PublishDialog
        token={token}
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        unsaved={anyDirty}
        onShowContentErrors={showContentErrors}
        onOpenSettings={openSettings}
        onOpenGuests={openGuests}
      />

      <Dialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Keluar dari halaman kelola?"
        description="Perubahan yang belum disimpan akan hilang."
      >
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmLogout(false)}>
            Tetap di sini
          </Button>
          <Button
            onClick={() => {
              setConfirmLogout(false);
              setWaDirty(false);
              setContentDirty(false);
              setSettingsDirty(false);
              logout.mutate();
            }}
          >
            Keluar
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

interface WaMessagePanelProps {
  scope: GuestScope;
  info: PortalInfo;
  onDirtyChange: (dirty: boolean) => void;
}

/** Tab Pesan WA: the editor, previewed with the newest guest, and Link Umum (fitur 10 §8). */
function WaMessagePanel({ scope, info, onDirtyChange }: WaMessagePanelProps) {
  const latestGuest = useLatestGuest(scope);
  return (
    <div className="space-y-4">
      <WaMessageEditor
        scope={scope}
        previewGuest={latestGuest && { name: latestGuest.name, link: latestGuest.link }}
        publicUrl={info.publicUrl}
        readOnly={info.readOnly}
        onDirtyChange={onDirtyChange}
      />
      <PublicLinkTools publicUrl={info.publicUrl} invitationActive={info.effectiveStatus === "AKTIF"} />
    </div>
  );
}
