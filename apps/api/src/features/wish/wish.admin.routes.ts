import { Router } from "express";
import { invitationIdFromAdminUrl } from "../../shared/lib/invitation-scope";
import { createWishController } from "./wish.controller";

/**
 * Mounted at /api/admin/invitations/:id/wishes (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path.
 */
export function createWishAdminRouter(): Router {
  const controller = createWishController({ kind: "admin" }, invitationIdFromAdminUrl);
  const router = Router({ mergeParams: true });
  router.get("/", controller.list);
  // Fixed paths before "/:wishId".
  router.get("/summary", controller.summary);
  router.get("/export.csv", controller.exportCsv);
  router.patch("/:wishId", controller.update);
  router.delete("/:wishId", controller.remove);
  return router;
}
