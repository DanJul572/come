import type { CatalogTemplate } from "@come/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";
import { formatRupiah } from "@/shared/lib/format";
import {
  type CatalogFilter,
  type FilterOption,
  cardLabel,
  catalogHref,
  categoryOptions,
  filterCatalog,
  hasManyCategories,
  pickLandingTemplates,
  styleOptions,
} from "../lib/catalog";
import { orderLinkProps } from "../lib/order";

export interface CatalogItem extends CatalogTemplate {
  /** Where "Pesan" goes, or null (no button). Computed on the server (getOrderHref). */
  orderHref: string | null;
}

/**
 * The catalog of the landing page and of /katalog (docs/features/14-landing-katalog.md rules
 * 2 and 4, docs/features/18-katalog-gaya.md rules 5 and 9–16). Server components: the chips of
 * /katalog are links, so the filter lives in the address and needs no JavaScript.
 */

/** Rule 4 of fitur 14: no template for sale yet. */
function CatalogEmpty({ contactHref }: { contactHref: string | null }) {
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

function TemplateGrid({
  items,
  showCategory,
  cardHeading,
}: {
  items: CatalogItem[];
  showCategory: boolean;
  cardHeading: "h2" | "h3";
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.slug}>
          <TemplateCard item={item} showCategory={showCategory} heading={cardHeading} />
        </li>
      ))}
    </ul>
  );
}

function TemplateCard({
  item,
  showCategory,
  heading: Heading,
}: {
  item: CatalogItem;
  showCategory: boolean;
  heading: "h2" | "h3";
}) {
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
        <Heading className="mt-1 font-display text-xl leading-tight sm:text-2xl">{item.name}</Heading>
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

/** Landing page (rules 9–11): featured templates, links per style, and "Lihat semua". */
export function FeaturedCatalog({ items, contactHref }: { items: CatalogItem[]; contactHref: string | null }) {
  if (items.length === 0) return <CatalogEmpty contactHref={contactHref} />;
  const { shown, hasMore } = pickLandingTemplates(items);
  const styles = styleOptions(items);

  return (
    <div>
      <p className="site-label mb-6 text-[0.625rem]">Template pilihan</p>
      <TemplateGrid items={shown} showCategory={hasManyCategories(items)} cardHeading="h3" />

      <div className="mt-14 flex flex-col gap-8 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
        {styles.length > 0 ? (
          <nav aria-label="Cari berdasarkan gaya" className="text-sm">
            <span className="text-ink-soft">Cari berdasarkan gaya:</span>{" "}
            {styles.map((style, index) => (
              <span key={style.code}>
                {index > 0 ? <span aria-hidden> · </span> : null}
                <Link href={catalogHref({ style: style.code })} className="site-link inline-block py-3">
                  {style.label}
                </Link>
              </span>
            ))}
          </nav>
        ) : null}
        {hasMore ? (
          <Link href={catalogHref()} className="site-button site-button--solid shrink-0 self-start md:self-auto">
            Lihat semua template ({items.length})
            <ArrowRight className="size-4" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** One row of filter chips. The chip of the current value goes back to "Semua" (rule 14). */
function FilterChips({
  label,
  options,
  current,
  hrefFor,
}: {
  label: string;
  options: FilterOption[];
  current: string | null;
  hrefFor: (code: string | null) => string;
}) {
  const chips = [{ code: null, text: "Semua" }, ...options.map((o) => ({ code: o.code, text: `${o.label} (${o.count})` }))];
  return (
    // Wraps instead of scrolling sideways, so the selected chip is always on screen.
    <nav className="flex flex-wrap gap-2" aria-label={label}>
      {chips.map((chip) => {
        const selected = chip.code === current;
        return (
          <Link
            key={chip.code ?? ""}
            href={hrefFor(selected ? null : chip.code)}
            scroll={false}
            aria-current={selected ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center border px-4 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase transition-colors",
              selected ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink",
            )}
          >
            {chip.text}
          </Link>
        );
      })}
    </nav>
  );
}

/** /katalog (rules 12–16): every template, filtered by category and style from the address. */
export function CatalogBrowser({
  items,
  filter,
  contactHref,
}: {
  items: CatalogItem[];
  filter: CatalogFilter;
  contactHref: string | null;
}) {
  if (items.length === 0) return <CatalogEmpty contactHref={contactHref} />;
  const manyCategories = hasManyCategories(items);
  const inCategory = filterCatalog(items, { category: filter.category, style: null });
  const shown = filterCatalog(items, filter);

  return (
    <div>
      <div className="mb-10 space-y-3">
        {manyCategories ? (
          <FilterChips
            label="Filter kategori"
            options={categoryOptions(items)}
            current={filter.category}
            hrefFor={(category) => catalogHref({ category, style: filter.style })}
          />
        ) : null}
        <FilterChips
          label="Filter gaya"
          options={styleOptions(inCategory)}
          current={filter.style}
          hrefFor={(style) => catalogHref({ category: filter.category, style })}
        />
      </div>
      <p className="mb-6 text-sm text-ink-soft" aria-live="polite">
        {shown.length} template
      </p>
      <TemplateGrid items={shown} showCategory={manyCategories} cardHeading="h2" />
    </div>
  );
}
