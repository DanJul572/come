// Public surface of the template feature. Other features and app.ts import ONLY from here.
export { createTemplatePublicRouter } from "./template.public.routes";
export { createTemplateRouter } from "./template.routes";
export { templateService } from "./template.service";
export { syncTemplates } from "./template.sync";
export type { TemplateSyncResult } from "./template.sync";
