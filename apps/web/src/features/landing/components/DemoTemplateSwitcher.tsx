"use client";

import type { CatalogTemplate } from "@come/shared";
import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";

interface DemoTemplateSwitcherProps {
  /** Slug of the template on screen. */
  current: string;
  /** Templates for sale in the same category, from the catalog. */
  templates: CatalogTemplate[];
  /** The ?to= name of this demo, kept when switching so the guest's name stays on the cover. */
  guestName: string | null;
}

/**
 * "Template lain" on the demo page: a button at the top right that opens a sheet with the
 * other templates of the catalog, each opening its own demo. Outside the template, so it
 * looks the same on every design. Hidden when there is nothing to switch to.
 */
export function DemoTemplateSwitcher({ current, templates, guestName }: DemoTemplateSwitcherProps) {
  const [open, setOpen] = useState(false);
  if (templates.filter((template) => template.slug !== current).length === 0) return null;

  const query = guestName ? `?to=${encodeURIComponent(guestName)}` : "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed top-2 right-2 z-50 inline-flex h-10 items-center gap-1.5 border border-white/25 bg-black/85 px-2 text-[0.625rem] font-semibold tracking-[0.1em] text-white uppercase shadow-lg backdrop-blur hover:bg-black"
      >
        <LayoutGrid className="size-4" />
        Template lain
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Pilih template lain"
        description="Isi undangan tetap sama, hanya desainnya yang berganti."
        className="rounded-none max-sm:rounded-none"
      >
        <ul className="grid grid-cols-3 gap-x-3 gap-y-5">
          {templates.map((template) => {
            const isCurrent = template.slug === current;
            return (
              <li key={template.slug}>
                <Link
                  href={`${template.demoPath}${query}`}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="group block"
                >
                  <span
                    className={cn(
                      "relative block aspect-3/4 overflow-hidden border bg-muted",
                      isCurrent ? "border-foreground ring-2 ring-foreground" : "border-border group-hover:border-foreground",
                    )}
                  >
                    <img
                      src={template.thumbnailUrl}
                      alt=""
                      width={600}
                      height={800}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                    {isCurrent ? (
                      <span className="absolute inset-x-0 bottom-0 bg-foreground py-1 text-center text-[0.5625rem] font-semibold tracking-[0.16em] text-background uppercase">
                        Sedang dilihat
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1.5 block text-xs leading-tight font-medium">{template.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button variant="outline" className="rounded-none" onClick={() => setOpen(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
