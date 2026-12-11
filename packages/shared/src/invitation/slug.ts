import { z } from "zod";

/** Slug rules, docs/features/04-undangan.md §5 rules 1–3. */
export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 50;

/**
 * Paths already used by the app (or by Nginx / Next.js) at the root of the domain.
 * An invitation with one of these slugs could never be opened at domain.com/<slug>.
 */
export const RESERVED_SLUGS: readonly string[] = [
  "admin",
  "api",
  "demo",
  "preview",
  "kelola",
  "uploads",
  "templates",
  "_next",
  "login",
  "static",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  // Landing page and self-service ordering (docs/features/14-landing-katalog.md rule 9).
  "pesan",
  "pesanan",
  "katalog",
  "syarat-ketentuan",
  "kebijakan-refund",
  "kontak",
  "bantuan",
  "faq",
  "tentang",
  "harga",
  "sitemap",
  "robots",
];

/** Lower-case letters, digits and "-", never "-" at the start or the end. */
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export const SLUG_TAKEN_MESSAGE = "Slug sudah dipakai undangan lain";
export const SLUG_LOCKED_MESSAGE = "Slug tidak bisa diubah setelah undangan pernah aktif";

/** Why a slug is not allowed, or null when its FORMAT is fine (uniqueness is checked by the API). */
export function getSlugFormatError(slug: string): string | null {
  if (slug === "") return "Slug wajib diisi";
  if (slug.length < SLUG_MIN_LENGTH) return `Slug minimal ${SLUG_MIN_LENGTH} karakter`;
  if (slug.length > SLUG_MAX_LENGTH) return `Slug maksimal ${SLUG_MAX_LENGTH} karakter`;
  if (!SLUG_PATTERN.test(slug)) {
    return "Slug hanya boleh huruf kecil, angka, dan tanda -, dan tidak boleh diawali atau diakhiri -";
  }
  if (RESERVED_SLUGS.includes(slug)) return "Slug ini dipakai oleh sistem, pilih slug lain";
  return null;
}

/** Spaces around are removed and upper case is lowered before the rules are checked. */
export const slugField = z
  .string({ error: "Slug wajib diisi" })
  .trim()
  .toLowerCase()
  .superRefine((slug, ctx) => {
    const error = getSlugFormatError(slug);
    if (error) ctx.addIssue({ code: "custom", message: error });
  });

/**
 * Suggestion from the title (rule 4): "Budi & Ani" → "budi-ani", "Rénata & Ádi" →
 * "renata-adi". Returns "" when nothing usable is left (e.g. an empty title).
 */
export function suggestSlug(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, "");
  return getSlugFormatError(slug) === null ? slug : "";
}
