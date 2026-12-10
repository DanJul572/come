"use client";

import { useCallback, useSyncExternalStore } from "react";

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

const STORAGE_PREFIX = "come:page-size:";
const listeners = new Set<() => void>();
/** Used when localStorage cannot be written (private mode, storage off): kept for this visit only. */
const memory = new Map<string, string>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string): string | null {
  const kept = memory.get(key);
  if (kept !== undefined) return kept;
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
}

/**
 * Rows per page of one list (`key`: "invitations", "guests", "rsvps"), remembered in this
 * browser so the admin does not pick it again for every invitation. Only values from
 * PAGE_SIZE_OPTIONS are accepted; anything else gives `fallback`.
 */
export function usePageSize(key: string, fallback: number): [number, (size: number) => void] {
  const stored = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const parsed = Number(stored);
  const size = (PAGE_SIZE_OPTIONS as readonly number[]).includes(parsed) ? parsed : fallback;

  const setSize = useCallback(
    (next: number) => {
      try {
        window.localStorage.setItem(STORAGE_PREFIX + key, String(next));
      } catch {
        memory.set(key, String(next));
      }
      for (const listener of listeners) listener();
    },
    [key],
  );

  return [size, setSize];
}
