import { pernikahan } from "./pernikahan";
import type { AnyCategoryDefinition } from "./types";

/**
 * Registry of every category. To add one: create a folder next to pernikahan/ and add
 * it to this list (docs/features/02-kategori-section.md §4 "Menambah kategori baru").
 * The API creates its category_settings row on the next start.
 */
const categoryList = [pernikahan] as const;

export type Category = (typeof categoryList)[number];
export type CategoryCode = Category["code"];
/** The exact definition of one category, e.g. CategoryByCode<"pernikahan">. */
export type CategoryByCode<C extends CategoryCode> = Extract<Category, { code: C }>;

/** All categories, in display order. */
export const categories: readonly AnyCategoryDefinition[] = categoryList;

const categoriesByCode = new Map<string, AnyCategoryDefinition>(categories.map((category) => [category.code, category]));

/** The category with this code, or undefined (codes come from URLs and the database). */
export function getCategory(code: string): AnyCategoryDefinition | undefined {
  return categoriesByCode.get(code);
}

export function isCategoryCode(code: string): code is CategoryCode {
  return categoriesByCode.has(code);
}

export { defineCategory, defineSection } from "./define";
export { REQUIRED_MESSAGE, getYoutubeVideoId, imageSchema, isGoogleMapsUrl } from "./fields";
export { createDefaultContent, validateContent } from "./validate";
export { pickEnabledSections } from "./view";
export type { ViewContentOf } from "./view";
export type { ContentValidationResult } from "./validate";
export * from "./pernikahan";
export type * from "./types";
