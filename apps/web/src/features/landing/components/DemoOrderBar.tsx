"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { formatRupiah } from "@/shared/lib/format";
import { orderLinkProps } from "../lib/order";

interface DemoOrderBarProps {
  name: string;
  price: number;
  orderHref: string;
}

/**
 * "Pesan template ini" on the demo page (docs/features/14-landing-katalog.md rule 7).
 * Floats above the template at the bottom, leaving the bottom-right corner free for the
 * template's music button. Closing it lasts until the page is loaded again.
 */
export function DemoOrderBar({ name, price, orderHref }: DemoOrderBarProps) {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto mr-14 flex w-full max-w-md items-center gap-2 border border-white/25 bg-black/90 py-1.5 pr-1.5 pl-2 text-white shadow-2xl backdrop-blur sm:mr-0">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex size-9 shrink-0 items-center justify-center text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Tutup"
        >
          <X className="size-4" />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="text-xs text-white/70">{formatRupiah(price)}</p>
        </div>
        <a
          {...orderLinkProps(orderHref)}
          className="inline-flex h-11 shrink-0 items-center bg-white px-4 text-[0.625rem] font-semibold tracking-[0.2em] text-black uppercase hover:bg-white/85"
        >
          Pesan template ini
        </a>
      </div>
    </div>
  );
}
