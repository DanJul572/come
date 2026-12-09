"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LogoutButton, useMe } from "@/features/auth";
import { Button } from "@/shared/ui/button";
import { Sidebar } from "./Sidebar";

/**
 * Frame of every logged-in admin page (docs/features/13-dashboard-admin.md §6):
 * sidebar on the left from the md breakpoint, a drawer opened from the header on
 * phones, and a header with the admin's name and the Keluar button.
 */
export function AdminLayout({ children }: { children: ReactNode }) {
  const { data: admin } = useMe();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Stable identity: the drawer's effect (focus + Escape listener) must not re-run
  // every time this layout re-renders.
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <div className="min-h-dvh bg-muted/40 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r bg-background md:block">
        <Sidebar />
      </aside>

      {drawerOpen ? <MobileDrawer onClose={closeDrawer} /> : null}

      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
          <Button
            variant="ghost"
            className="px-2 md:hidden"
            aria-label="Buka menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </Button>
          <div className="ml-auto flex items-center gap-1 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{admin?.name}</span>
            <LogoutButton />
          </div>
        </header>
        {/* Full width: wide screens show more of the tables instead of empty margins. */}
        <main className="w-full p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

/** Menu drawer for phones. Closes on a menu click, on the backdrop and with Escape. */
function MobileDrawer({ onClose }: { onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus(); // keyboard users land inside the drawer
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
      <div className="absolute inset-0 bg-black/40" aria-hidden="true" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-64 max-w-[80vw] bg-background shadow-lg">
        <Button
          ref={closeButton}
          variant="ghost"
          className="absolute top-2.5 right-2 px-2"
          aria-label="Tutup menu"
          onClick={onClose}
        >
          ✕
        </Button>
        <Sidebar onNavigate={onClose} />
      </div>
    </div>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
    </svg>
  );
}
