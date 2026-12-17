"use client";

import { useEffect, useId, useRef, useState } from "react";

interface WishTextProps {
  text: string;
  /** Lines shown while closed: 4 on the invitation, 3 in the portal/admin list (rules 13, 28). */
  lines?: number;
  className?: string;
  buttonClassName?: string;
}

/**
 * The text of one wish, cut at `lines` lines (docs/features/17-ucapan.md rule 13). The
 * "Selengkapnya" button only shows when the text is really cut: measured after rendering
 * and again whenever the width changes. Plain text, line breaks kept (`pre-line`), long
 * words and URLs wrapped so they never push the page sideways.
 */
export function WishText({ text, lines = 4, className, buttonClassName }: WishTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || open) return;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, lines, open]);

  return (
    <>
      <p
        ref={ref}
        id={id}
        className={className}
        style={{
          whiteSpace: "pre-line",
          overflowWrap: "anywhere",
          ...(open
            ? {}
            : { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden" }),
        }}
      >
        {text}
      </p>
      {cut || open ? (
        <button
          type="button"
          className={buttonClassName}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Tutup" : "Selengkapnya"}
        </button>
      ) : null}
    </>
  );
}
