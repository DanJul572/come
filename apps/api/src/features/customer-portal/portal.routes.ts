import { Router } from "express";
import { portalAdminController, portalController } from "./portal.controller";
import { requirePortal } from "./portal.middleware";

/**
 * Mounted at /api/portal/:token, BEFORE requirePortal (see app.ts): login and logout need
 * no session. Other paths fall through to requirePortal and the portal API.
 */
export function createPortalAuthRouter(): Router {
  const router = Router({ mergeParams: true });
  router.post("/login", portalController.login);
  router.post("/logout", portalController.logout);
  return router;
}

/** GET /api/portal/:token, behind requirePortal. */
export function createPortalInfoRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/", portalController.info);
  return router;
}

/** Mounted at /api/admin/invitations/:id/portal (requireAdmin runs before, see app.ts). */
export function createPortalAdminRouter(): Router {
  const router = Router({ mergeParams: true });
  router.post("/regenerate-pin", portalAdminController.regeneratePin);
  return router;
}

export { requirePortal };
