import type { z } from "zod";

/**
 * Contract every category must follow (docs/features/02-kategori-section.md §4).
 * A category is defined ONCE in code and used by the admin form, the API validation
 * and the invitation templates.
 */

/** "draft" = save as draft (types and max lengths only), "full" = activation (all rules). */
export type ValidationMode = "draft" | "full";

/** A stored image: the media row id plus its public URL (served by Nginx from /uploads). */
export interface Image {
  mediaId: string;
  url: string;
}

export interface SectionDefinition<TKey extends string = string, TData = unknown> {
  /** Stable key stored in `invitations.content`, e.g. "mempelai". Never rename once used. */
  key: TKey;
  /** Shown to the admin, e.g. "Mempelai". */
  label: string;
  description?: string;
  /** true = the section can never be disabled (e.g. cover). */
  required: boolean;
  defaultEnabled: boolean;
  /** Loose validation used when saving a draft: required fields may be empty. */
  draftSchema: z.ZodType<TData>;
  /** Full validation used on activation, only for enabled sections. */
  schema: z.ZodType<TData>;
  /** Data of the section in a brand new invitation. Must pass draftSchema. */
  defaultData: TData;
}

// `any` is deliberate: a list of sections mixes many different data types.
export type AnySectionDefinition = SectionDefinition<string, any>;

/** One entry of `invitations.content`: the toggle and the data (kept even when disabled). */
export interface SectionEntry<TData> {
  enabled: boolean;
  data: TData;
}

/** Shape of `invitations.content` for a given list of sections, keyed by section key. */
export type ContentOf<TSections extends readonly AnySectionDefinition[]> = {
  [S in TSections[number] as S["key"]]: SectionEntry<S["defaultData"]>;
};

/** One validation problem, in the API error `details` format. */
export interface ContentIssue {
  /** Dot path without "data", e.g. "acara.items.0.alamat" or "countdown.enabled". */
  path: string;
  /** Section key the problem belongs to, so the form can mark that panel red. */
  section: string;
  message: string;
}

/**
 * Ready-to-publish example content: every field filled in with example text and cartoon
 * images, EXCEPT what only the customer knows (for Pernikahan: the couple's names and the
 * dates), so filling in those is enough to publish.
 */
export interface StarterContent<TContent> {
  /**
   * Example images, one file per key in apps/api/assets/starter-media/<category code>/<key>.webp.
   * The API copies them as media of the new invitation, so they behave like uploads.
   */
  imageKeys: readonly string[];
  /** Keys whose image is also the link preview (1200×630 JPEG <key>-og.jpg next to it). */
  ogImageKeys: readonly string[];
  // Method syntax: lets a category with a specific content type sit in a list of categories.
  /** The content, with `images[key]` being the copied media of each key of imageKeys. */
  build(images: Readonly<Record<string, Image>>): TContent;
}

/**
 * A design style of templates, e.g. "floral" → "Floral & Alam" (docs/features/18-katalog-gaya.md
 * rules 1–4). Used as a filter on /katalog and shown on the catalog card.
 */
export interface TemplateStyle {
  /** Used in the URL (/katalog?gaya=floral). Never change once used. */
  code: string;
  label: string;
}

export interface CategoryDefinition<
  TCode extends string = string,
  TSections extends readonly AnySectionDefinition[] = readonly AnySectionDefinition[],
  TStyles extends readonly TemplateStyle[] = readonly TemplateStyle[],
> {
  /** Stored in `invitations.category_code` and the URL. Never change once used. */
  code: TCode;
  label: string;
  /**
   * Words before the title in the page title and link preview, e.g. "The Wedding of" →
   * "The Wedding of Budi & Ani" (docs/features/07-tampilan-undangan.md rule 4).
   */
  ogTitlePrefix: string;
  /** Order of the admin form. The order on the invitation page comes from the template. */
  sections: TSections;
  /** Styles a template of this category can have, in display order (fitur 18 rule 1). */
  styles: TStyles;
  /** Initial value of `category_settings.default_wa_message`; the admin can edit it later. */
  defaultWaMessage: string;
  /** Initial content of the category's demo invitation. */
  demoContent: ContentOf<TSections>;
  /**
   * Content of an invitation made from a paid online order (docs/features/16-pemesanan-online.md
   * rule 13a). Optional: a category without it starts from createDefaultContent.
   */
  starter?: StarterContent<ContentOf<TSections>>;

  // Method syntax (not arrow properties) on purpose: it lets a category with a
  // specific content type be stored in a list of CategoryDefinition.
  /** e.g. "Budi & Ani". Empty string when the names are not filled in yet. */
  getTitle(content: ContentOf<TSections>): string;
  /** Main event date as YYYY-MM-DD, or null when not filled in yet. */
  getEventDate(content: ContentOf<TSections>): string | null;
  /** Description for the link preview (Open Graph). */
  getOgDescription(content: ContentOf<TSections>): string;
  /** Image for the link preview, or null to use the template's default image. */
  getOgImage(content: ContentOf<TSections>): Image | null;
  /**
   * Rules that involve MORE THAN ONE section (e.g. countdown needs acara). Runs after
   * every section passed its own schema. Not in the original contract (§4): added
   * because a per-section schema cannot see the other sections.
   */
  validateContent?(content: ContentOf<TSections>, mode: ValidationMode): ContentIssue[];
}

export type AnyCategoryDefinition = CategoryDefinition<string, readonly AnySectionDefinition[]>;
