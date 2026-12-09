import { Router } from "express";
import { invitationController } from "./invitation.controller";

/**
 * Mounted at /api/admin/invitations. requireAdmin is applied once for all of
 * /api/admin in app.ts, so the routes here are admin-only already.
 */
export function createInvitationRouter(): Router {
  const router = Router();
  router.get("/", invitationController.list);
  router.post("/", invitationController.create);
  // Before "/:id", otherwise "check-slug" would be taken as an id.
  router.get("/check-slug", invitationController.checkSlug);
  router.get("/:id", invitationController.detail);
  router.put("/:id/content", invitationController.saveContent);
  router.put("/:id/settings", invitationController.updateSettings);
  router.post("/:id/activate", invitationController.activate);
  router.post("/:id/deactivate", invitationController.deactivate);
  router.delete("/:id", invitationController.remove);
  router.get("/:id/portal", invitationController.portalAccess);
  return router;
}

/**
 * GET /api/admin/categories/:code/demo and PUT …/demo/music. Lives in this feature (the category feature
 * must not depend on invitation internals) and is mounted next to the category router.
 */
export function createCategoryDemoRouter(): Router {
  const router = Router();
  router.get("/:code/demo", invitationController.demoOfCategory);
  router.put("/:code/demo/music", invitationController.updateDemoMusic);
  return router;
}
