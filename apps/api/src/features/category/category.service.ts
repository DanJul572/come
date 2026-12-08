import {
  categories,
  getCategory,
  getTemplatesOfCategory,
  type AnyCategoryDefinition,
  type CategoryDetail,
  type CategorySummary,
  type UpdateCategoryWaMessageInput,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { invitationService } from "../invitation";
import { categoryRepository, type CategorySettingWithEditor } from "./category.repository";

/**
 * Categories themselves live in code (@come/shared); the database only holds what the
 * admin can change (category_settings). Every response is built from the code
 * registry, so a category is visible even before its settings row exists.
 */

function requireCategory(code: string): AnyCategoryDefinition {
  const category = getCategory(code);
  if (!category) throw AppError.notFound("Kategori tidak ditemukan");
  return category;
}

function toSummary(category: AnyCategoryDefinition, demoIds: Map<string, string>): CategorySummary {
  return {
    code: category.code,
    label: category.label,
    sectionCount: category.sections.length,
    // Templates in the code registry, i.e. the available ones (inactive included).
    templateCount: getTemplatesOfCategory(category.code).length,
    // Created by the sync at API start; null only if that has not run yet.
    demoInvitationId: demoIds.get(category.code) ?? null,
  };
}

function toDetail(
  category: AnyCategoryDefinition,
  setting: CategorySettingWithEditor | null,
  demoIds: Map<string, string>,
): CategoryDetail {
  return {
    ...toSummary(category, demoIds),
    sections: category.sections.map((section) => ({
      key: section.key,
      label: section.label,
      description: section.description ?? null,
      required: section.required,
      defaultEnabled: section.defaultEnabled,
    })),
    // Fallback to the text in code only if the sync has not created the row yet.
    defaultWaMessage: setting?.defaultWaMessage ?? category.defaultWaMessage,
    defaultWaMessageEdit: setting?.updatedBy
      ? { at: setting.updatedAt.toISOString(), byName: setting.updatedBy.name }
      : null,
  };
}

export const categoryService = {
  async list(): Promise<CategorySummary[]> {
    const demoIds = await invitationService.getDemoIds();
    return categories.map((category) => toSummary(category, demoIds));
  },

  async getDetail(code: string): Promise<CategoryDetail> {
    const category = requireCategory(code);
    const [setting, demoIds] = await Promise.all([categoryRepository.findByCode(code), invitationService.getDemoIds()]);
    return toDetail(category, setting, demoIds);
  },

  /**
   * Changes the category's default WhatsApp message. Invitations with their own
   * message (invitations.wa_message) keep it; those without one follow this default
   * immediately, because the message is resolved when it is used (fitur 10).
   */
  async updateWaMessage(code: string, input: UpdateCategoryWaMessageInput, adminId: string): Promise<CategoryDetail> {
    const category = requireCategory(code);
    const setting = await categoryRepository.saveWaMessage(code, input.defaultWaMessage, adminId);
    return toDetail(category, setting, await invitationService.getDemoIds());
  },

  /** The default message used by invitations without their own message (for fitur 10). */
  async getDefaultWaMessage(code: string): Promise<string> {
    const category = requireCategory(code);
    const setting = await categoryRepository.findByCode(code);
    return setting?.defaultWaMessage ?? category.defaultWaMessage;
  },
};
