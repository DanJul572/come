import { useSyncExternalStore } from "react";

/**
 * true while the media query matches. On the server (and the first client render) it is
 * `serverValue`, so the markup matches before hydration.
 */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
