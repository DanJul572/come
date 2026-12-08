import { getCategory } from "../categories";
import type { TemplateMeta } from "./types";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Problems of one template's metadata, as readable sentences (empty = valid). Checks the
 * rules TypeScript cannot: every section of the category exactly once, cover first
 * (docs/features/03-template.md §5.1 and §5.3). Used by templates.test.ts for EVERY
 * template in the registry, so a broken new template fails the test run.
 */
export function checkTemplateMeta(template: TemplateMeta): string[] {
  const problems: string[] = [];

  if (!SLUG_PATTERN.test(template.slug)) {
    problems.push(`slug "${template.slug}" must be lower-case words joined by "-"`);
  }

  const category = getCategory(template.categoryCode);
  if (!category) {
    problems.push(`category "${template.categoryCode}" does not exist`);
    return problems;
  }

  const order: readonly string[] = template.sectionOrder;
  const keys = category.sections.map((section) => section.key);

  const missing = keys.filter((key) => !order.includes(key));
  if (missing.length > 0) problems.push(`sectionOrder is missing: ${missing.join(", ")}`);

  const unknown = order.filter((key) => !keys.includes(key));
  if (unknown.length > 0) problems.push(`sectionOrder has unknown sections: ${unknown.join(", ")}`);

  const duplicates = order.filter((key, index) => order.indexOf(key) !== index);
  if (duplicates.length > 0) problems.push(`sectionOrder has duplicates: ${[...new Set(duplicates)].join(", ")}`);

  if (order[0] !== "cover") problems.push(`sectionOrder must start with "cover"`);

  return problems;
}
