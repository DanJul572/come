import { Router } from "express";
import { whatsappController } from "./whatsapp.controller";

/**
 * Mounted at /api/admin/invitations/:id (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path. Other paths fall through
 * to the next router.
 */
export function createWhatsappAdminRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/wa-message", whatsappController.getMessage);
  router.put("/wa-message", whatsappController.saveMessage);
  router.delete("/wa-message", whatsappController.resetMessage);
  router.post("/guests/:guestId/sent", whatsappController.markSent);
  router.delete("/guests/:guestId/sent", whatsappController.markUnsent);
  return router;
}
