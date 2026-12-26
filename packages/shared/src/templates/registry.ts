import { getCategory, type CategoryCode, type TemplateStyle } from "../categories";
import type { TemplateMeta } from "./types";

/**
 * Identity function that only exists for typing: it keeps the literal slug and category,
 * and makes TypeScript reject a section key that does not belong to that category.
 */
function defineTemplate<const S extends string, const C extends CategoryCode>(
  template: TemplateMeta<C> & { slug: S },
): TemplateMeta<C> & { slug: S } {
  return template;
}

/**
 * Registry of every template (docs/features/03-template.md §4.1). To add one, see the
 * steps in §5 "Langkah membuat template baru". The API creates its `templates` row
 * (price 0, inactive) on the next start; the web app needs a matching loader in
 * apps/web/src/templates/_core/registry.ts, which TypeScript enforces.
 */
const templateList = [
  defineTemplate({
    slug: "elegan-01",
    name: "Gading Kencana",
    categoryCode: "pernikahan",
    styles: ["elegan", "floral"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "modern-01",
    name: "Lembaran",
    categoryCode: "pernikahan",
    styles: ["minimalis"],
    // The love story follows the couple, before the date and the events.
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "love_story",
      "countdown",
      "acara",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "monokrom-01",
    name: "Hitam Putih",
    categoryCode: "pernikahan",
    styles: ["minimalis"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "botani-01",
    name: "Rimbun",
    categoryCode: "pernikahan",
    styles: ["floral"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "mawar-merah-01",
    name: "Kelopak Mawar",
    categoryCode: "pernikahan",
    styles: ["floral", "elegan"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "gunung-01",
    name: "Menuju Puncak",
    categoryCode: "pernikahan",
    styles: ["floral", "ilustrasi"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "wayang-01",
    name: "Lakon Asmara",
    categoryCode: "pernikahan",
    styles: ["tradisional", "elegan"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "neo-city-01",
    name: "Kota Neon",
    categoryCode: "pernikahan",
    styles: ["ilustrasi"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "senja-jakarta",
    name: "Senja Jakarta",
    categoryCode: "pernikahan",
    styles: ["ilustrasi"],
    // Its own route through the city: the countdown right after the opening, the couple
    // and their story before the events, the envelope before the RSVP. The wishes follow
    // the RSVP here too (docs/features/17-ucapan.md rule 2), so they come before penutup.
    sectionOrder: [
      "cover",
      "pembuka",
      "countdown",
      "mempelai",
      "love_story",
      "acara",
      "galeri",
      "video",
      "live_streaming",
      "amplop",
      "rsvp",
      "ucapan",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "sutra-merona",
    name: "Sutra Merona",
    categoryCode: "pernikahan",
    styles: ["elegan", "minimalis"],
    // The events come before the countdown, so the guest reads the date first.
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "acara",
      "countdown",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
  defineTemplate({
    slug: "langit-biru",
    name: "Langit Biru",
    categoryCode: "pernikahan",
    styles: ["minimalis"],
    sectionOrder: [
      "cover",
      "pembuka",
      "mempelai",
      "countdown",
      "acara",
      "love_story",
      "galeri",
      "video",
      "live_streaming",
      "rsvp",
      "ucapan",
      "amplop",
      "penutup",
    ],
  }),
] as const;

export type Template = (typeof templateList)[number];
export type TemplateSlug = Template["slug"];
/** The category of one template, e.g. TemplateCategoryOf<"elegan-01"> = "pernikahan". */
export type TemplateCategoryOf<S extends TemplateSlug> = Extract<Template, { slug: S }>["categoryCode"];

/** All templates, in display order. */
export const templates: readonly TemplateMeta[] = templateList;

const templatesBySlug = new Map<string, TemplateMeta>(templates.map((template) => [template.slug, template]));

/** The template with this slug, or undefined (slugs come from URLs and the database). */
export function getTemplateMeta(slug: string): TemplateMeta | undefined {
  return templatesBySlug.get(slug);
}

export function isTemplateSlug(slug: string): slug is TemplateSlug {
  return templatesBySlug.has(slug);
}

/**
 * Styles of a template with their labels, main style first (docs/features/18-katalog-gaya.md
 * rule 3). Empty for a slug that is not in the registry.
 */
export function getTemplateStyles(slug: string): TemplateStyle[] {
  const template = getTemplateMeta(slug);
  const categoryStyles = template ? getCategory(template.categoryCode)?.styles : undefined;
  if (!template || !categoryStyles) return [];
  return template.styles.flatMap((code) => {
    const style = categoryStyles.find((candidate) => candidate.code === code);
    return style ? [{ code: style.code, label: style.label }] : [];
  });
}

/** Templates of one category, in registry order. */
export function getTemplatesOfCategory(categoryCode: string): TemplateMeta[] {
  return templates.filter((template) => template.categoryCode === categoryCode);
}

/**
 * Static files of a template are served by Next.js from apps/web/public/templates/<slug>/
 * under fixed names, so the API and the admin page can build their URLs from the slug
 * alone (apps/web/src/templates/_core/registry.test.ts checks that the files exist).
 */
export const TEMPLATE_ASSET_FILES = {
  /** Picture of the cover for the admin list, 3:4 (600×800). */
  thumbnail: "thumbnail.jpg",
  /** Link preview image when the invitation has no cover photo, 1200×630 JPEG. */
  ogDefault: "og-default.jpg",
} as const;

export function getTemplateAssetUrl(slug: string, asset: keyof typeof TEMPLATE_ASSET_FILES): string {
  return `/templates/${slug}/${TEMPLATE_ASSET_FILES[asset]}`;
}

/** Path of the demo page of a template (fitur 07). Prefix it with the app's origin for a full link. */
export function getTemplateDemoPath(slug: string): string {
  return `/demo/${slug}`;
}
