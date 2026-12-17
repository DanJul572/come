import type { CategoryByCode, CategoryCode } from "../categories";

/** Section keys of one category, e.g. SectionKeyOf<"pernikahan"> = "cover" | "pembuka" | … */
export type SectionKeyOf<C extends CategoryCode> = CategoryByCode<C>["sections"][number]["key"];

/** Style codes of one category, e.g. StyleCodeOf<"pernikahan"> = "elegan" | "minimalis" | … */
export type StyleCodeOf<C extends CategoryCode> = CategoryByCode<C>["styles"][number]["code"];

/** Bounds of TemplateMeta.styles (docs/features/18-katalog-gaya.md rule 2). */
export const TEMPLATE_MIN_STYLES = 1;
export const TEMPLATE_MAX_STYLES = 3;

/**
 * Metadata of one template (docs/features/03-template.md §4.1). It lives in the shared
 * package because both apps need it: the API syncs it to the `templates` table, the web
 * app renders the sections in `sectionOrder`. The visual part (components, CSS) lives
 * in apps/web/src/templates/.
 */
export interface TemplateMeta<C extends CategoryCode = CategoryCode> {
  /** Stored in `templates.slug` and `invitations.template_slug`, used in /demo/<slug>. Never rename once used. */
  slug: string;
  /** Shown to the admin, e.g. "Gading Kencana". Synced to the database at every API start. */
  name: string;
  /** A template belongs to exactly ONE category (business rule §5.1). */
  categoryCode: C;
  /**
   * Order of the sections on the invitation page: every section of the category exactly
   * once, starting with "cover" (rule §5.3, checked by templates.test.ts).
   */
  sectionOrder: readonly SectionKeyOf<C>[];
  /**
   * 1–3 styles of the category, main style first (docs/features/18-katalog-gaya.md rules 2–3,
   * checked by templates.test.ts). Code only: not stored in the database.
   */
  styles: readonly StyleCodeOf<C>[];
}
