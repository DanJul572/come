import { categories, type AnyCategoryDefinition } from "@come/shared";
import { logger } from "../../shared/lib/logger";
import { ensureDemoInvitations } from "../invitation";
import { categoryRepository } from "./category.repository";

export interface CategorySyncResult {
  /** Codes whose category_settings row was created by this run. */
  created: string[];
  /** Codes in the database that no longer exist in code (rows are kept, see below). */
  unknown: string[];
  /** Codes whose demo invitation was created by this run. */
  demoCreated: string[];
}

/**
 * Runs at every API start (docs/01-arsitektur.md §7): brings the database in line
 * with the category registry in code.
 *
 * - A category without a category_settings row gets one, with the default WhatsApp
 *   message from code.
 * - Existing rows are NEVER overwritten: the admin may have edited the message.
 * - Rows of categories removed from code are kept (invitations still reference the
 *   code) and only logged as a warning.
 *
 * - A category without a demo invitation gets one, from demoContent in code
 *   (docs/features/04-undangan.md rule 23). An existing demo is never overwritten.
 *
 * @param registry the categories to sync; tests pass a list with a dummy category.
 */
export async function syncCategories(
  registry: readonly AnyCategoryDefinition[] = categories,
): Promise<CategorySyncResult> {
  const existing = new Set(await categoryRepository.findAllCodes());
  const missing = registry.filter((category) => !existing.has(category.code));

  if (missing.length > 0) {
    await categoryRepository.createMissing(
      missing.map((category) => ({ categoryCode: category.code, defaultWaMessage: category.defaultWaMessage })),
    );
  }

  const known = new Set(registry.map((category) => category.code));
  const unknown = [...existing].filter((code) => !known.has(code));
  if (unknown.length > 0) {
    logger.warn("category_settings has categories that are not in the code registry", { codes: unknown });
  }

  const demoCreated = await ensureDemoInvitations(registry);

  const created = missing.map((category) => category.code);
  logger.info("Categories synced", { created, demoCreated, total: registry.length });
  return { created, unknown, demoCreated };
}
