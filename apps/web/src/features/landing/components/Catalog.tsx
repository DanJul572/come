"use client";

import type { CatalogTemplate } from "@come/shared";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { formatRupiah } from "@/shared/lib/format";

export interface CatalogItem extends CatalogTemplate {
  /** Where "Pesan" goes, or null (no button). Computed on the server (getOrderHref). */
  orderHref: string | null;
}

const ALL = "";

/**
 * Template grid with category chips (docs/features/14-landing-katalog.md rules 2–4).
 * The chips only appear when the catalog has more than one category.
 */
export function Catalog({ items, contactHref }: { items: CatalogItem[]; contactHref: string | null }) {
  const [category, setCategory] = useState(ALL);

  const categories = [...new Map(items.map((item) => [item.categoryCode, item.categoryLabel])).entries()];
  const shown = category === ALL ? items : items.filter((item) => item.categoryCode === category);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-6 py-12 text-center">
        <p className="font-display text-2xl">Template sedang disiapkan.</p>
        {contactHref ? (
          <a href={contactHref} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-clay underline underline-offset-4">
            Hubungi kami lewat WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {categories.length > 1 ? (
        <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter kategori">
          {[[ALL, "Semua"] as const, ...categories].map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={category === code}
              onClick={() => setCategory(code)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
                category === code ? "border-ink bg-ink text-sand" : "border-line bg-sand hover:bg-sand-deep",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((item) => (
          <li key={item.slug}>
            <TemplateCard item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TemplateCard({ item }: { item: CatalogItem }) {
  return (
    <article className="group flex h-full flex-col">
      <Link
        href={item.demoPath}
        className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-sand-deep shadow-sm ring-1 ring-line"
        aria-label={`Lihat demo ${item.name}`}
      >
        <img
          src={item.thumbnailUrl}
          alt=""
          width={600}
          height={800}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="mt-3 flex-1">
        <p className="text-[0.6875rem] tracking-[0.18em] text-ink-soft uppercase">{item.categoryLabel}</p>
        <h3 className="mt-0.5 font-display text-xl leading-tight font-semibold sm:text-2xl">{item.name}</h3>
        <p className="mt-1 text-sm font-medium text-clay">{formatRupiah(item.price)}</p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Link
          href={item.demoPath}
          className={cn(
            "inline-flex h-11 items-center justify-center rounded-full border border-ink/25 px-3 text-sm font-medium hover:bg-sand-deep",
            !item.orderHref && "sm:col-span-2",
          )}
        >
          Lihat Demo
        </Link>
        {item.orderHref ? (
          <a
            href={item.orderHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-full bg-clay px-3 text-sm font-medium text-white hover:bg-clay-deep"
          >
            Pesan
          </a>
        ) : null}
      </div>
    </article>
  );
}
