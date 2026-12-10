"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { scrollToElement } from "@/shared/lib/scroll";
import { cn } from "@/shared/lib/utils";

/**
 * Round ↑ button at the bottom left on screens below 1024 px (docs/00-kuesioner-pagination.md
 * C2). It shows after about two screens of scrolling and takes the user back to `target` (the
 * search and filters). The left side keeps it clear of the portal's "+ Tambah Tamu" button;
 * --portal-bottom lifts it above the portal's tab bar.
 */
export function BackToTop({ target, label = "Kembali ke atas" }: { target: RefObject<HTMLElement | null>; label?: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setShown(window.scrollY > window.innerHeight * 2));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      // No focus move: focusing the search box would open the phone keyboard.
      onClick={() => scrollToElement(target.current)}
      className={cn(
        "fixed bottom-[calc(var(--portal-bottom,0px)+1rem)] left-4 z-20 inline-flex size-12 items-center justify-center rounded-full border bg-background shadow-lg transition-opacity lg:hidden",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <ArrowUp className="size-5" />
    </button>
  );
}
