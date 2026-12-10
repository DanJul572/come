import { Router } from "express";
import { invitationIdFromAdminUrl } from "../../shared/lib/invitation-scope";
import { createWhatsappController, type WhatsappController } from "./whatsapp.controller";

/** The same endpoints for the admin and the portal (docs/features/10-whatsapp.md §7). */
export function whatsappRoutes(controller: WhatsappController): Router {
  const router = Router({ mergeParams: true });
  router.get("/wa-message", controller.getMessage);
  router.put("/wa-message", controller.saveMessage);
  router.delete("/wa-message", controller.resetMessage);
  router.post("/guests/:guestId/sent", controller.markSent);
  router.delete("/guests/:guestId/sent", controller.markUnsent);
  return router;
}

/**
 * Mounted at /api/admin/invitations/:id (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path. Other paths fall through
 * to the next router.
 */
export function createWhatsappAdminRouter(): Router {
  return whatsappRoutes(createWhatsappController({ kind: "admin" }, invitationIdFromAdminUrl));
}
