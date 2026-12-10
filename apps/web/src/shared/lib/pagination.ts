/** A page number, or "gap" for the "…" between page numbers. */
export type PageItem = number | "gap";

/**
 * The page buttons of a numbered pager: always the first and last page, the current page with
 * one page on each side, and "…" for what is left out. A gap of a single page shows that page
 * instead, since a "…" button would take the same room.
 *
 * pageItems(5, 20) → [1, "gap", 4, 5, 6, "gap", 20]
 * pageItems(3, 20) → [1, 2, 3, 4, "gap", 20]
 */
export function pageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 1) return [1];
  const current = Math.min(Math.max(1, page), pageCount);
  const shown = new Set([1, pageCount, current - 1, current, current + 1]);
  // Fill a gap of exactly one page (e.g. 1 … 3 → 1 2 3).
  if (current - 3 === 1) shown.add(2);
  if (current + 3 === pageCount) shown.add(pageCount - 1);

  const pages = [...shown].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const items: PageItem[] = [];
  for (const [index, n] of pages.entries()) {
    const previous = pages[index - 1];
    if (previous !== undefined && n - previous > 1) items.push("gap");
    items.push(n);
  }
  return items;
}

/** The number of pages for `total` rows, at least 1. */
export function pageCountOf(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** The first and last row shown on `page` (1-based): 51–100 of 1.000. Both 0 when there are no rows. */
export function pageRange(page: number, pageSize: number, total: number): { from: number; to: number } {
  if (total <= 0) return { from: 0, to: 0 };
  const from = Math.min((page - 1) * pageSize + 1, total);
  return { from, to: Math.min(page * pageSize, total) };
}

/** A positive whole number from a URL parameter, or `fallback`. */
export function parsePageParam(value: string | null | undefined, fallback = 1): number {
  if (!value || !/^\d{1,6}$/.test(value)) return fallback;
  const n = Number(value);
  return n >= 1 ? n : fallback;
}
