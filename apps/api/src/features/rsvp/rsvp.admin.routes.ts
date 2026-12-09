import { Router } from "express";
import { rsvpController } from "./rsvp.controller";

/**
 * Mounted at /api/admin/invitations/:id/rsvps (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path.
 */
export function createRsvpAdminRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/", rsvpController.list);
  // Fixed paths before "/:rsvpId".
  router.get("/summary", rsvpController.summary);
  router.get("/export.csv", rsvpController.exportCsv);
  router.delete("/:rsvpId", rsvpController.remove);
  return router;
}
