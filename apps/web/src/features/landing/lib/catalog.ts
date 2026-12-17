import { FEATURED_TEMPLATE_LIMIT, categories, type CatalogTemplate } from "@come/shared";

/**
 * Choosing and filtering catalog templates for the landing page and /katalog
 * (docs/features/18-katalog-gaya.md rules 5, 9–16). Pure functions, so the server
 * components stay small and every rule is unit tested.
 */

type CatalogEntry = Pick<CatalogTemplate, "categoryCode" | "categoryLabel" | "styles" | "isFeatured">;

/**
 * Text above the name on a catalog card (rule 5): the styles, joined by a dot, with the
 * category in front when the catalog has more than one category.
 */
export function cardLabel(template: Pick<CatalogTemplate, "categoryLabel" | "styles">, showCategory: boolean): string {
  const parts = template.styles.map((style) => style.label);
  if (showCategory || parts.length === 0) parts.unshift(template.categoryLabel);
  return parts.join(" · ");
}

/** true when the templates belong to more than one category (fitur 14 rule 3). */
export function hasManyCategories(templates: Pick<CatalogTemplate, "categoryCode">[]): boolean {
  return new Set(templates.map((template) => template.categoryCode)).size > 1;
}

/**
 * The templates of the landing page (rule 9). A catalog of 8 or fewer is shown whole.
 * A bigger one shows its featured templates (at most 8, catalog order), or its first 8
 * when none is featured; `hasMore` then asks for the "Lihat semua" button.
 */
export function pickLandingTemplates<T extends CatalogEntry>(items: readonly T[]): { shown: T[]; hasMore: boolean } {
  if (items.length <= FEATURED_TEMPLATE_LIMIT) return { shown: [...items], hasMore: false };
  const featured = items.filter((item) => item.isFeatured);
  const shown = (featured.length > 0 ? featured : items).slice(0, FEATURED_TEMPLATE_LIMIT);
  return { shown, hasMore: true };
}

export interface FilterOption {
  code: string;
  label: string;
  /** Templates of the list that have this category or style. */
  count: number;
}

/** Order of every style code: categories in registry order, then each category's styles. */
const styleRank = new Map<string, number>();
for (const category of categories) {
  for (const style of category.styles) if (!styleRank.has(style.code)) styleRank.set(style.code, styleRank.size);
}

/**
 * Styles that at least one template of the list has, with their counts (rules 10 and 14),
 * in the order of the category's style list.
 */
export function styleOptions(items: readonly CatalogEntry[]): FilterOption[] {
  const options = new Map<string, FilterOption>();
  for (const item of items) {
    for (const style of item.styles) {
      const option = options.get(style.code) ?? { code: style.code, label: style.label, count: 0 };
      option.count += 1;
      options.set(style.code, option);
    }
  }
  const rank = (code: string) => styleRank.get(code) ?? Number.MAX_SAFE_INTEGER;
  return [...options.values()].sort((a, b) => rank(a.code) - rank(b.code) || a.label.localeCompare(b.label));
}

/** Categories of the list, in catalog order, with their counts (rule 13). */
export function categoryOptions(items: readonly CatalogEntry[]): FilterOption[] {
  const options = new Map<string, FilterOption>();
  for (const item of items) {
    const option = options.get(item.categoryCode) ?? { code: item.categoryCode, label: item.categoryLabel, count: 0 };
    option.count += 1;
    options.set(item.categoryCode, option);
  }
  return [...options.values()];
}

export interface CatalogFilter {
  /** Category code, or null for every category. */
  category: string | null;
  /** Style code, or null for every style. */
  style: string | null;
}

/** First value of a query parameter (Next.js gives an array when it is repeated). */
function firstValue(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first ? first : null;
}

/**
 * Reads ?kategori= and ?gaya= (rules 13–15). A value that is unknown, or that no template of
 * the list has, means "every": the page then shows the whole list instead of an empty grid.
 */
export function readCatalogFilter(
  items: readonly CatalogEntry[],
  params: { kategori?: string | string[] | undefined; gaya?: string | string[] | undefined },
): CatalogFilter {
  const wantedCategory = firstValue(params.kategori);
  const category = items.some((item) => item.categoryCode === wantedCategory) ? wantedCategory : null;
  const inCategory = category ? items.filter((item) => item.categoryCode === category) : items;
  const wantedStyle = firstValue(params.gaya);
  const style = inCategory.some((item) => item.styles.some((s) => s.code === wantedStyle)) ? wantedStyle : null;
  return { category, style };
}

/** The templates that match the filter, in catalog order. */
export function filterCatalog<T extends CatalogEntry>(items: readonly T[], filter: CatalogFilter): T[] {
  return items.filter(
    (item) =>
      (filter.category === null || item.categoryCode === filter.category) &&
      (filter.style === null || item.styles.some((style) => style.code === filter.style)),
  );
}

/** Address of /katalog with a filter; parameters that are null are left out. */
export function catalogHref(filter: Partial<CatalogFilter> = {}): string {
  const query = new URLSearchParams();
  if (filter.category) query.set("kategori", filter.category);
  if (filter.style) query.set("gaya", filter.style);
  const search = query.toString();
  return search ? `/katalog?${search}` : "/katalog";
}
