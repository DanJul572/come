"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Warns before unsaved changes are lost (§8 tab Konten):
 * - closing or reloading the tab: the browser's own "leave site?" prompt;
 * - clicking a link inside the app: the click is held, and `pendingHref` is set so the
 *   page can ask in a dialog; `leave()` then continues to that page.
 *
 * Not covered: the browser's back/forward buttons. The App Router has no way to
 * cancel those.
 */
export function useUnsavedChangesGuard(active: boolean) {
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;

    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = ""; // Older browsers only show the prompt with this.
    }

    function onClick(event: MouseEvent) {
      // Modified clicks open a new tab, so nothing on this page is lost.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return; // Another site: beforeunload asks.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      // Capture phase on document runs before Next's <Link> handler, so stopping here
      // cancels both the client-side navigation and the browser's own.
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(`${url.pathname}${url.search}${url.hash}`);
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);

  return {
    pendingHref,
    stay: () => setPendingHref(null),
    leave: () => {
      const href = pendingHref;
      setPendingHref(null);
      if (href) router.push(href);
    },
  };
}

export type UnsavedChangesGuard = ReturnType<typeof useUnsavedChangesGuard>;
