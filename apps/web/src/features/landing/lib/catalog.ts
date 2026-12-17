import type { CatalogTemplate } from "@come/shared";

/**
 * Text above the name on a catalog card (docs/features/18-katalog-gaya.md rule 5): the styles,
 * joined by a dot, with the category in front when the catalog has more than one category.
 */
export function cardLabel(template: Pick<CatalogTemplate, "categoryLabel" | "styles">, showCategory: boolean): string {
  const parts = template.styles.map((style) => style.label);
  if (showCategory || parts.length === 0) parts.unshift(template.categoryLabel);
  return parts.join(" · ");
}

/** true when the templates belong to more than one category (fitur 14 rule 3). */
export function hasManyCategories(templates: Pick<CatalogTemplate, "categoryCode">[]): boolean {
  return new Set(templates.map((template) => template.categoryCode)).size > 1;
}
