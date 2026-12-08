"use client";

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

interface InvitationOpenState {
  /** true after the guest pressed "Buka Undangan". */
  opened: boolean;
  open: () => void;
}

const InvitationOpenContext = createContext<InvitationOpenState | null>(null);

/** Whether the invitation was opened. For components inside CoverGate (MusicPlayer, the open button). */
export function useInvitationOpen(): InvitationOpenState {
  const state = use(InvitationOpenContext);
  if (!state) throw new Error("useInvitationOpen must be used inside <CoverGate>");
  return state;
}

/** Locks or unlocks page scrolling. Both elements: iOS Safari ignores overflow on body alone. */
function setScrollLocked(locked: boolean): void {
  const value = locked ? "hidden" : "";
  document.documentElement.style.overflow = value;
  document.body.style.overflow = value;
}

interface CoverGateProps {
  /** The rendered Cover section: the only thing visible until the guest opens the invitation. */
  cover: ReactNode;
  /** Every other section, after the cover. */
  children: ReactNode;
}

/**
 * Shows the cover and locks scrolling until the guest presses "Buka Undangan"
 * (OpenInvitationButton, placed by the template inside its Cover). Opening unlocks
 * scrolling, starts the music (MusicPlayer reacts to `opened`) and scrolls to the
 * first section after the cover. The browser only allows sound after such a click.
 */
export function CoverGate({ cover, children }: CoverGateProps) {
  const [opened, setOpened] = useState(false);
  const restRef = useRef<HTMLDivElement>(null);

  // The page always starts at the cover, also after a reload half-way down.
  useEffect(() => {
    if (opened) return;
    window.scrollTo(0, 0);
    setScrollLocked(true);
    return () => setScrollLocked(false);
  }, [opened]);

  const open = useCallback(() => {
    setScrollLocked(false);
    setOpened(true);
    // Wait one frame so the unlocked page can scroll.
    requestAnimationFrame(() => restRef.current?.scrollIntoView({ behavior: "smooth" }));
  }, []);

  const state = useMemo(() => ({ opened, open }), [opened, open]);

  return (
    <InvitationOpenContext value={state}>
      {cover}
      <div ref={restRef}>{children}</div>
    </InvitationOpenContext>
  );
}

interface OpenInvitationButtonProps {
  className?: string;
  children?: ReactNode;
}

/** The "Buka Undangan" button. Styled by the template; disappears once the invitation is open. */
export function OpenInvitationButton({ className, children = "Buka Undangan" }: OpenInvitationButtonProps) {
  const { opened, open } = useInvitationOpen();
  if (opened) return null;
  return (
    <button type="button" className={className} onClick={open}>
      {children}
    </button>
  );
}
