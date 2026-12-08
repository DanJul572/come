import { templates, type TemplateMeta } from "@come/shared";
import { logger } from "../../shared/lib/logger";
import { templateRepository } from "./template.repository";

export interface TemplateSyncResult {
  /** New templates: a row was created with price 0, inactive. */
  created: string[];
  /** Templates that were unavailable and are back in code (they stay inactive). */
  restored: string[];
  /** Templates removed from code by this run: now unavailable and inactive. */
  removed: string[];
  /** Templates whose category in code differs from the database (database kept). */
  categoryMismatch: string[];
}

/**
 * Runs at every API start (docs/01-arsitektur.md §7): brings the `templates` table in
 * line with the template registry in code (docs/features/03-template.md §5.8–5.9).
 *
 * - A template without a row gets one: price 0, inactive. The admin sets the price
 *   and activates it from the dashboard.
 * - A template still in code gets its name from code and is available.
 * - A template removed from code is marked unavailable and inactive. The row is kept,
 *   because invitations may still reference the slug.
 * - Price and active status of existing rows are NEVER overwritten.
 * - The category of an existing row is never changed: invitations of that category
 *   use it. A different category in code is logged as a warning (developer mistake).
 *
 * @param registry the templates to sync; tests pass their own list.
 */
export async function syncTemplates(registry: readonly TemplateMeta[] = templates): Promise<TemplateSyncResult> {
  const rows = await templateRepository.findAllForSync();
  const rowsBySlug = new Map(rows.map((row) => [row.slug, row]));

  const missing = registry.filter((template) => !rowsBySlug.has(template.slug));
  if (missing.length > 0) {
    await templateRepository.createMissing(
      missing.map(({ slug, categoryCode, name }) => ({ slug, categoryCode, name })),
    );
  }

  const restored: string[] = [];
  const categoryMismatch: string[] = [];
  for (const template of registry) {
    const row = rowsBySlug.get(template.slug);
    if (!row) continue;
    if (row.categoryCode !== template.categoryCode) categoryMismatch.push(template.slug);
    if (row.name !== template.name || !row.isAvailable) {
      await templateRepository.refreshFromCode(template.slug, template.name);
      if (!row.isAvailable) restored.push(template.slug);
    }
  }
  if (categoryMismatch.length > 0) {
    logger.warn("Template category in code differs from the database; the database value is kept", {
      slugs: categoryMismatch,
    });
  }

  const inCode = new Set(registry.map((template) => template.slug));
  const removed = rows.filter((row) => row.isAvailable && !inCode.has(row.slug)).map((row) => row.slug);
  if (removed.length > 0) {
    await templateRepository.markUnavailable(removed);
    logger.warn("Templates removed from code were marked unavailable", { slugs: removed });
  }

  const created = missing.map((template) => template.slug);
  logger.info("Templates synced", { created, restored, removed, total: registry.length });
  return { created, restored, removed, categoryMismatch };
}
