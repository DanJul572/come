import {
  ACTIVATE_UNAVAILABLE_MESSAGE,
  ACTIVATE_WITHOUT_PRICE_MESSAGE,
  FEATURED_LIMIT_MESSAGE,
  FEATURED_TEMPLATE_LIMIT,
  FEATURE_UNAVAILABLE_MESSAGE,
  ZERO_PRICE_WHILE_ACTIVE_MESSAGE,
  categories,
  getCategory,
  getTemplateAssetUrl,
  getTemplateDemoPath,
  getTemplateStyles,
  isTemplateSlug,
  templates,
  type CatalogTemplate,
  type ListTemplatesQuery,
  type TemplateSummary,
  type UpdateTemplateInput,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { invitationService } from "../invitation";
import { templateRepository, type TemplateRow } from "./template.repository";

/**
 * Templates themselves live in code (@come/shared + apps/web/src/templates); the
 * database holds what the admin can change: price, active status (§5.8) and the
 * featured flag (docs/features/18-katalog-gaya.md rules 6–8).
 */

function toSummary(row: TemplateRow, usedCounts: Map<string, number>): TemplateSummary {
  return {
    slug: row.slug,
    name: row.name,
    categoryCode: row.categoryCode,
    categoryLabel: getCategory(row.categoryCode)?.label ?? row.categoryCode,
    styles: getTemplateStyles(row.slug),
    price: row.price,
    isActive: row.isActive,
    isAvailable: row.isAvailable,
    isFeatured: row.isFeatured,
    usedCount: usedCounts.get(row.slug) ?? 0,
    // The public address of the web app (APP_URL), e.g. https://domain.com/demo/elegan-01.
    demoUrl: new URL(getTemplateDemoPath(row.slug), config.appOrigin).toString(),
    // The image files are removed together with the template's code.
    thumbnailUrl: row.isAvailable ? getTemplateAssetUrl(row.slug, "thumbnail") : null,
  };
}

/**
 * Display order: categories in registry order, then templates in registry order;
 * templates removed from code (not in the registry) last, by name.
 */
const categoryRank = new Map(categories.map((category, index) => [category.code, index]));
const templateRank = new Map(templates.map((template, index) => [template.slug, index]));
const UNRANKED = Number.MAX_SAFE_INTEGER;

function compareRows(a: TemplateRow, b: TemplateRow): number {
  const byCategory =
    (categoryRank.get(a.categoryCode) ?? UNRANKED) - (categoryRank.get(b.categoryCode) ?? UNRANKED) ||
    a.categoryCode.localeCompare(b.categoryCode);
  if (byCategory !== 0) return byCategory;
  return (templateRank.get(a.slug) ?? UNRANKED) - (templateRank.get(b.slug) ?? UNRANKED) || a.name.localeCompare(b.name);
}

/**
 * Checks the rules of §5.8 on the values the row WILL have after the update, and
 * reports the error on the field the admin just changed.
 */
function assertCanUpdate(row: TemplateRow, input: UpdateTemplateInput): void {
  if (input.isActive === true && !row.isAvailable) {
    throw AppError.conflict(ACTIVATE_UNAVAILABLE_MESSAGE);
  }
  const isActive = input.isActive ?? row.isActive;
  const price = input.price ?? row.price;
  if (isActive && price === 0) {
    // Lowering the price of an active template vs. activating a template without a price.
    throw input.price === 0 && input.isActive === undefined
      ? AppError.invalidField("price", ZERO_PRICE_WHILE_ACTIVE_MESSAGE)
      : AppError.invalidField("isActive", ACTIVATE_WITHOUT_PRICE_MESSAGE);
  }
  if (input.isFeatured === true && !row.isAvailable) {
    throw AppError.conflict(FEATURE_UNAVAILABLE_MESSAGE);
  }
}

/**
 * docs/features/18-katalog-gaya.md rule 6: at most 8 featured templates, active or not. Only
 * checked when a template BECOMES featured. Without a lock: two admins featuring the 8th
 * template at the same moment could reach 9, which only makes the landing page show 8 of them.
 */
async function assertFeaturedLimit(row: TemplateRow, input: UpdateTemplateInput): Promise<void> {
  if (input.isFeatured !== true || row.isFeatured) return;
  if ((await templateRepository.countFeatured()) >= FEATURED_TEMPLATE_LIMIT) {
    throw AppError.invalidField("isFeatured", FEATURED_LIMIT_MESSAGE);
  }
}

export const templateService = {
  async list(query: ListTemplatesQuery): Promise<TemplateSummary[]> {
    const [rows, usedCounts] = await Promise.all([
      templateRepository.findMany({ categoryCode: query.category, isActive: query.active }),
      invitationService.countByTemplate(),
    ]);
    return rows.sort(compareRows).map((row) => toSummary(row, usedCounts));
  },

  /**
   * The public catalog of the landing page (docs/features/14-landing-katalog.md rule 1):
   * active AND available templates that the code still knows, in the admin list's order.
   * Read on every request, so a price change by the admin shows at once (rule 8).
   */
  async catalog(): Promise<CatalogTemplate[]> {
    const rows = await templateRepository.findMany({ isActive: true });
    return rows
      .filter((row) => row.isAvailable && row.price > 0 && isTemplateSlug(row.slug))
      .sort(compareRows)
      .map((row) => ({
        slug: row.slug,
        name: row.name,
        categoryCode: row.categoryCode,
        categoryLabel: getCategory(row.categoryCode)?.label ?? row.categoryCode,
        styles: getTemplateStyles(row.slug),
        isFeatured: row.isFeatured,
        price: row.price,
        thumbnailUrl: getTemplateAssetUrl(row.slug, "thumbnail"),
        demoPath: getTemplateDemoPath(row.slug),
      }));
  },

  /**
   * Changes price, active status and/or the featured flag. Invitations that already use the
   * template are not affected.
   */
  async update(slug: string, input: UpdateTemplateInput): Promise<TemplateSummary> {
    const row = await templateRepository.findBySlug(slug);
    if (!row) throw AppError.notFound("Template tidak ditemukan");
    assertCanUpdate(row, input);
    await assertFeaturedLimit(row, input);
    const [updated, usedCounts] = await Promise.all([
      templateRepository.update(slug, input),
      invitationService.countByTemplate(),
    ]);
    return toSummary(updated, usedCounts);
  },
};
