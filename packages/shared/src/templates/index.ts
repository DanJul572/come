export {
  TEMPLATE_ASSET_FILES,
  getTemplateAssetUrl,
  getTemplateDemoPath,
  getTemplateMeta,
  getTemplateStyles,
  getTemplatesOfCategory,
  isTemplateSlug,
  templates,
} from "./registry";
export type { Template, TemplateCategoryOf, TemplateSlug } from "./registry";
export { checkTemplateMeta } from "./validate";
export { TEMPLATE_MAX_STYLES, TEMPLATE_MIN_STYLES } from "./types";
export type { SectionKeyOf, StyleCodeOf, TemplateMeta } from "./types";
