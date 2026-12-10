// Public surface of the WhatsApp feature. Other features and app.ts import ONLY from here.
export { createWhatsappAdminRouter } from "./whatsapp.admin.routes";
export { createWhatsappPortalRouter } from "./whatsapp.portal.routes";
export { whatsappService, type WhatsappActor } from "./whatsapp.service";
