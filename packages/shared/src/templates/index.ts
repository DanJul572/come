export {
  TEMPLATE_ASSET_FILES,
  getTemplateAssetUrl,
  getTemplateDemoPath,
  getTemplateMeta,
  getTemplatesOfCategory,
  isTemplateSlug,
  templates,
} from "./registry";
export type { Template, TemplateCategoryOf, TemplateSlug } from "./registry";
export { checkTemplateMeta } from "./validate";
export type { SectionKeyOf, TemplateMeta } from "./types";
