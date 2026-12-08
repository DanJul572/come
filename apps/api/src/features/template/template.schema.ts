// Request schemas live in @come/shared because the web page validates the same data.
// Re-exported so this feature has one import point.
export { listTemplatesQuerySchema, updateTemplateSchema } from "@come/shared";
export type { ListTemplatesQuery, UpdateTemplateInput } from "@come/shared";
