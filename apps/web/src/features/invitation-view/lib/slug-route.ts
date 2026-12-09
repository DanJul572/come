import { getSlugFormatError } from "@come/shared";

export type SlugRoute =
  | { kind: "ok"; slug: string }
  /** Typed with capitals, e.g. /Budi-Ani: send to the lower-case address (308). */
  | { kind: "redirect"; slug: string }
  /** Can never be an invitation: 404 without asking the API. */
  | { kind: "not-found" };

/** What /<slug> does with the path it received (questionnaire 07 B1). */
export function resolveSlugRoute(raw: string): SlugRoute {
  const slug = raw.toLowerCase();
  if (getSlugFormatError(slug) !== null) return { kind: "not-found" };
  return slug === raw ? { kind: "ok", slug } : { kind: "redirect", slug };
}

/** The same address with another path, keeping ?g= / ?to= (they may appear more than once). */
export function withQuery(path: string, searchParams: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item);
  }
  return query.size > 0 ? `${path}?${query}` : path;
}
