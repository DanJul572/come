"use client";

import { useCallback, useEffect, useRef } from "react";
import { formatThousands } from "@/shared/lib/format";
import { Button } from "./button";

/** Start loading the next page when the end of the list is this close below the screen. */
const LOAD_AHEAD_PX = 600;

interface LoadMoreProps {
  /** Rows on screen. */
  loaded: number;
  /** Rows matching the filter (all pages). */
  total: number;
  /** What the rows are: "tamu", "respons". */
  noun: string;
  hasNextPage: boolean;
  /** The next page is being fetched: the button says "Memuat…". */
  loadingMore: boolean;
  /** Do not load by itself now (the list is refetching or still shows the previous filter). */
  paused: boolean;
  /** The last "next page" failed: stop loading by itself until the button is pressed. */
  failed: boolean;
  onLoadMore: () => void;
}

/**
 * The end of a card list on phones (docs/00-kuesioner-pagination.md C1): the next page loads by
 * itself when the end comes within ~600 px, and the "Muat lebih banyak" button stays as a backup
 * (no IntersectionObserver, a failed load). Then "Menampilkan 150 dari 1.000 tamu", or "Semua
 * 1.000 tamu sudah ditampilkan" once everything is there.
 */
export function LoadMore({ loaded, total, noun, hasNextPage, loadingMore, paused, failed, onLoadMore }: LoadMoreProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  const ready = hasNextPage && !loadingMore && !paused && !failed;
  // Read by the observer and scroll listener, which are set up once.
  const latest = useRef({ ready, onLoadMore });
  useEffect(() => {
    latest.current = { ready, onLoadMore };
  });

  const tryLoad = useCallback(() => {
    const element = sentinel.current;
    if (!latest.current.ready || !element || element.offsetParent === null) return;
    if (element.getBoundingClientRect().top <= window.innerHeight + LOAD_AHEAD_PX) latest.current.onLoadMore();
  }, []);

  // The observer alone is not enough: it may not report "far" again after a page lands under
  // the sentinel, and then never reports "near". So scrolling checks too (once per frame).
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tryLoad);
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(tryLoad, { rootMargin: `0px 0px ${LOAD_AHEAD_PX}px 0px` });
    if (sentinel.current) observer?.observe(sentinel.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [tryLoad]);

  // After each page lands: if the end is still near (short pages, tall screen), go on.
  useEffect(() => {
    if (ready) tryLoad();
  }, [ready, tryLoad]);

  if (total <= 0) return null;

  return (
    <div className="space-y-3">
      <div ref={sentinel} aria-hidden="true" className="h-px" />
      {failed ? <p className="text-center text-sm text-destructive">Gagal memuat {noun} berikutnya.</p> : null}
      {hasNextPage ? (
        <Button variant="outline" className="h-11 w-full" disabled={loadingMore} onClick={onLoadMore}>
          {loadingMore
            ? "Memuat…"
            : failed
              ? "Coba lagi"
              : `Muat lebih banyak (${formatThousands(total - loaded)} lagi)`}
        </Button>
      ) : null}
      <p className="text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {hasNextPage
          ? `Menampilkan ${formatThousands(loaded)} dari ${formatThousands(total)} ${noun}`
          : `Semua ${formatThousands(total)} ${noun} sudah ditampilkan`}
      </p>
    </div>
  );
}
