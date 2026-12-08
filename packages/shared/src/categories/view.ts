import type { SectionEntry } from "./types";

/**
 * What an invitation page receives: the DATA of the enabled sections only, keyed by
 * section key. Disabled sections are left out entirely, so their data never reaches
 * the guest's browser (docs/features/07-tampilan-undangan.md §8.1).
 */
export type ViewContentOf<TContent> = {
  [K in keyof TContent]?: TContent[K] extends SectionEntry<infer TData> ? TData : never;
};

/** Turns stored content ({ enabled, data } per section) into view content. */
export function pickEnabledSections<TContent extends Record<string, SectionEntry<unknown>>>(
  content: TContent,
): ViewContentOf<TContent> {
  const view: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(content)) {
    if (entry.enabled) view[key] = entry.data;
  }
  return view as ViewContentOf<TContent>;
}
