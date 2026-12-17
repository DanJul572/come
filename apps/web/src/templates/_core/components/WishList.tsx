"use client";

import { WISH_EMPTY_MESSAGE } from "@come/shared";
import { useEffect, useRef } from "react";
import type { WishListState } from "../hooks/useWishes";
import { formatWishTime } from "../lib/relative-time";
import "./wishes.css";
import { WishText } from "./WishText";

interface WishListProps {
  list: WishListState;
  className?: string;
}

/**
 * The wishes on the invitation (docs/features/17-ucapan.md rules 11–17): the count, then a
 * box that scrolls on its own (max ±420 px, `--tpl-wish-height`) without moving the page,
 * newest first. Older wishes load 20 at a time when the end of the box comes near
 * (IntersectionObserver inside the box), with "Muat lebih banyak" always there as a
 * fallback. Looks: wishes.css, themed by each template through `--tpl-wish-*` variables.
 */
export function WishList({ list, className }: WishListProps) {
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const { items, total, hasMore, loading, failed, loadMore } = list;

  useEffect(() => {
    const root = box.current;
    const target = end.current;
    if (!root || !target || !hasMore || loading || failed) return;
    // Made again after every page: if the end is still in sight, the next page follows.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { root, rootMargin: "200px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loading, failed, loadMore, items.length]);

  const empty = items.length === 0 && !hasMore;

  return (
    <div className={className ? `tpl-wishes ${className}` : "tpl-wishes"}>
      <p className="tpl-wish-count">{`${total} ucapan`}</p>
      {empty ? (
        <p className="tpl-wish-empty">{WISH_EMPTY_MESSAGE}</p>
      ) : (
        <div ref={box} className="tpl-wish-box" role="region" aria-label="Daftar ucapan" tabIndex={0}>
          <ul className="tpl-wish-items">
            {items.map((wish) => (
              <li key={wish.id} className="tpl-wish">
                <div className="tpl-wish-head">
                  <p className="tpl-wish-name">{wish.name}</p>
                  {/* The server and the browser may be a minute apart. */}
                  <time className="tpl-wish-time" dateTime={wish.sentAt} suppressHydrationWarning>
                    {formatWishTime(wish.sentAt)}
                  </time>
                </div>
                <WishText text={wish.message} className="tpl-wish-text" buttonClassName="tpl-wish-link" />
              </li>
            ))}
          </ul>
          {hasMore || loading || failed ? (
            <div ref={end} className="tpl-wish-foot">
              {loading ? (
                <p role="status">Memuat…</p>
              ) : failed ? (
                <p role="alert">
                  Gagal memuat.{" "}
                  <button type="button" className="tpl-wish-link" onClick={loadMore}>
                    Coba lagi
                  </button>
                </p>
              ) : (
                <button type="button" className="tpl-wish-link" onClick={loadMore}>
                  Muat lebih banyak
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
