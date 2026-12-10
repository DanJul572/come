import { Router } from "express";
import { invitationIdFromAdminUrl } from "../../shared/lib/invitation-scope";
import { createRsvpController } from "./rsvp.controller";

/**
 * Mounted at /api/admin/invitations/:id/rsvps (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path.
 */
export function createRsvpAdminRouter(): Router {
  const controller = createRsvpController({ kind: "admin" }, invitationIdFromAdminUrl);
  const router = Router({ mergeParams: true });
  router.get("/", controller.list);
  // Fixed paths before "/:rsvpId".
  router.get("/summary", controller.summary);
  router.get("/export.csv", controller.exportCsv);
  router.delete("/:rsvpId", controller.remove);
  return router;
}
