import {
  getTemplateMeta,
  isTemplateSlug,
  type TemplateCategoryOf,
  type TemplateMeta,
  type TemplateSlug,
} from "@come/shared";
import type { AnyTemplateModule, TemplateModule } from "./types";

type TemplateLoaders = {
  [S in TemplateSlug]: () => Promise<{ default: TemplateModule<TemplateCategoryOf<S>> }>;
};

/**
 * slug → import() of the template module (docs/features/03-template.md §4, rule §5.7).
 * The import is dynamic so an invitation page only loads the code of its own template.
 *
 * Typed against the shared registry: a template in @come/shared without a loader here,
 * a loader for an unknown slug, or a module of the wrong category fails the build.
 */
export const templateLoaders: TemplateLoaders = {
  "elegan-01": () => import("../pernikahan/elegan-01"),
  "modern-01": () => import("../pernikahan/modern-01"),
  "monokrom-01": () => import("../pernikahan/monokrom-01"),
  "botani-01": () => import("../pernikahan/botani-01"),
  "mawar-merah-01": () => import("../pernikahan/mawar-merah-01"),
  "gunung-01": () => import("../pernikahan/gunung-01"),
  "wayang-01": () => import("../pernikahan/wayang-01"),
  "neo-city-01": () => import("../pernikahan/neo-city-01"),
  "senja-jakarta": () => import("../pernikahan/senja-jakarta"),
  "sutra-merona": () => import("../pernikahan/sutra-merona"),
  "langit-biru": () => import("../pernikahan/langit-biru"),
};

export interface LoadedTemplate {
  meta: TemplateMeta;
  module: AnyTemplateModule;
}

/** The template with this slug, or null if it is not in the registry (the page shows 404). */
export async function loadTemplate(slug: string): Promise<LoadedTemplate | null> {
  if (!isTemplateSlug(slug)) return null;
  const meta = getTemplateMeta(slug)!;
  const { default: module } = await templateLoaders[slug]();
  if (module.slug !== slug) {
    throw new Error(`Template module for "${slug}" declares slug "${module.slug}"`);
  }
  // Safe widening: the renderer only passes each section the data of its own key.
  return { meta, module: module as unknown as AnyTemplateModule };
}
