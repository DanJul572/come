import { Router } from "express";
import { invitationIdFromAdminUrl } from "../../shared/lib/invitation-scope";
import { createGuestController, type GuestController } from "./guest.controller";
import { uploadCsv } from "./guest.upload";

/** The same endpoints for the admin and the portal (docs/features/08-tamu.md §7). */
export function guestRoutes(controller: GuestController): Router {
  const router = Router({ mergeParams: true });
  router.get("/", controller.list);
  router.post("/", controller.create);
  // Fixed paths before "/:guestId".
  router.get("/import-template.csv", controller.importTemplate);
  router.post("/import", uploadCsv, controller.importCsv);
  router.post("/bulk-delete", controller.bulkDelete);
  router.put("/:guestId", controller.update);
  router.delete("/:guestId", controller.remove);
  return router;
}

/**
 * Mounted at /api/admin/invitations/:id/guests (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path.
 */
export function createGuestAdminRouter(): Router {
  return guestRoutes(createGuestController({ kind: "admin" }, invitationIdFromAdminUrl));
}
