import type {
  AnySectionDefinition,
  RsvpAttendance,
  CategoryByCode,
  CategoryCode,
  ContentOf,
  PublicWishes,
  SectionEntry,
  ViewContentOf,
} from "@come/shared";
import type { ComponentType, ReactNode } from "react";

/**
 * Contract between the core (renderer, hooks) and every template
 * (docs/features/03-template.md §4.2–4.3). A template only draws; everything that is
 * logic (section toggles, guest name, music, RSVP, countdown) lives in _core.
 */

type SectionsOf<C extends CategoryCode> = CategoryByCode<C>["sections"] extends infer S extends
  readonly AnySectionDefinition[]
  ? S
  : never;

/** Stored content of one category: { enabled, data } per section. */
export type CategoryContent<C extends CategoryCode> = ContentOf<SectionsOf<C>>;

/** Section keys of one category, e.g. "cover" | "mempelai" | … for "pernikahan". */
export type SectionKey<C extends CategoryCode> = keyof CategoryContent<C> & string;

/** Data of one section, already typed by the category's schema. */
export type SectionData<C extends CategoryCode, K extends SectionKey<C>> =
  CategoryContent<C>[K] extends SectionEntry<infer TData> ? TData : never;

/**
 * What the page receives: the data of the ENABLED sections only. A disabled section is
 * missing, so a section that reads another section (e.g. Countdown reads acara) must
 * handle `undefined`.
 */
export type ViewContent<C extends CategoryCode> = ViewContentOf<CategoryContent<C>>;

export type ViewMode = "public" | "demo" | "preview";

export interface ViewContext {
  /** demo and preview never save anything (RSVP is simulated). */
  mode: ViewMode;
  guest: {
    /** From the guest list (?g=) or the free link (?to=); null = no name given. */
    name: string | null;
    code: string | null;
    /** true = registered guest: the RSVP name is locked. */
    registered: boolean;
    /** The registered guest's previous RSVP answer, to fill the form again (fitur 09 rule 8). */
    rsvp: { attendance: RsvpAttendance; pax: number } | null;
    /** The registered guest's own wish, even a hidden one, to fill the form again (fitur 17 rule 5). */
    wish: { message: string } | null;
  };
  /** The wishes of the invitation (fitur 17); null when the section is off. */
  wishes: ViewWishes | null;
  invitation: {
    /** null in demo mode (the demo has no slug). */
    slug: string | null;
    rsvpOpen: boolean;
    rsvpMaxPax: number;
  };
}

export interface SectionProps<C extends CategoryCode, K extends SectionKey<C>> {
  data: SectionData<C, K>;
  /** All enabled sections, e.g. the Cover needs the names from mempelai. */
  content: ViewContent<C>;
  ctx: ViewContext;
}

export interface LayoutProps<C extends CategoryCode> {
  content: ViewContent<C>;
  ctx: ViewContext;
  children: ReactNode;
}

export interface TemplateModule<C extends CategoryCode> {
  /** Must equal the slug in @come/shared templates (checked by loadTemplate). */
  slug: string;
  categoryCode: C;
  /** Wraps the whole page: background, ornaments, fonts, the scoped CSS class. */
  Layout: ComponentType<LayoutProps<C>>;
  /** One component for EVERY section of the category: a missing one fails the build. */
  sections: { [K in SectionKey<C>]: ComponentType<SectionProps<C, K>> };
  /** Link preview image when the invitation has no cover photo (public/templates/<slug>/). */
  ogDefaultImage: string;
  /** Extra classes for the floating music button (MusicPlayer), to match the design. */
  musicPlayerClassName?: string;
}

/** A template of any category, as handled by the renderer. */
export type AnyTemplateModule = TemplateModule<CategoryCode>;

/** Background music of the invitation (fitur 06); null = no music. */
export interface ViewMusic {
  url: string;
}

/** The first page of wishes, and where the next pages come from (docs/features/17-ucapan.md rule 16). */
export interface ViewWishes extends PublicWishes {
  /**
   * API path of the next pages, relative to /api: the public page or the preview's own
   * endpoint; null in the demo (fixed samples, no infinite scroll, rule 18).
   */
  pagePath: string | null;
}
