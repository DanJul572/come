// Public surface of the customer portal feature. Other features and app.ts import ONLY from here.
export {
  createPortalAdminRouter,
  createPortalAuthRouter,
  createPortalInfoRouter,
  requirePortal,
} from "./portal.routes";
