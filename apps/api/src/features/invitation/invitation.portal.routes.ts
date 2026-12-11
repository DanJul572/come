import { Router } from "express";
import { invitationPortalController } from "./invitation.controller";

/**
 * Mounted at /api/portal/:token, behind requirePortal (see app.ts): the customer's
 * content and settings (docs/features/15-konten-customer.md §7) and publishing a paid online
 * order (docs/features/16-pemesanan-online.md §7).
 */
export function createInvitationPortalRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/content", invitationPortalController.content);
  router.put("/content", invitationPortalController.saveContent);
  router.get("/settings", invitationPortalController.settings);
  router.put("/settings", invitationPortalController.updateSettings);
  router.get("/check-slug", invitationPortalController.checkSlug);
  router.post("/publish", invitationPortalController.publish); // fitur 16 rule 18
  return router;
}
