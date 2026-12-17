"use client";

import type { CatalogTemplate } from "@come/shared";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { formatRupiah } from "@/shared/lib/format";
import { cardLabel, hasManyCategories } from "../lib/catalog";
import { orderLinkProps } from "../lib/order";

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
      <div className="border border-dashed border-ink/40 px-6 py-12 text-center">
        <p className="font-display text-2xl italic">Template sedang disiapkan.</p>
        {contactHref ? (
          <a href={contactHref} target="_blank" rel="noopener noreferrer" className="site-link mt-3 inline-block">
            Hubungi kami lewat WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {categories.length > 1 ? (
        <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter kategori">
          {[[ALL, "Semua"] as const, ...categories].map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={category === code}
              onClick={() => setCategory(code)}
              className={cn(
                "min-h-11 shrink-0 border px-4 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase transition-colors",
                category === code ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink",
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
            <TemplateCard item={item} showCategory={hasManyCategories(items)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TemplateCard({ item, showCategory }: { item: CatalogItem; showCategory: boolean }) {
  return (
    <article className="group flex h-full flex-col">
      <Link
        href={item.demoPath}
        className="relative block aspect-[3/4] overflow-hidden border border-ink bg-paper-deep"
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
      <div className="mt-4 flex-1">
        <p className="site-label text-[0.625rem]">{cardLabel(item, showCategory)}</p>
        <h3 className="mt-1 font-display text-xl leading-tight sm:text-2xl">{item.name}</h3>
        <p className="mt-1 text-sm font-semibold">{formatRupiah(item.price)}</p>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Link href={item.demoPath} className={cn("site-button site-button--sm", !item.orderHref && "sm:col-span-2")}>
          Lihat Demo
        </Link>
        {item.orderHref ? (
          <a {...orderLinkProps(item.orderHref)} className="site-button site-button--solid site-button--sm">
            Pesan
          </a>
        ) : null}
      </div>
    </article>
  );
}
