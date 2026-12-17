import { Router } from "express";
import { invitationIdFromPortal } from "../../shared/lib/invitation-scope";
import { createWishController } from "./wish.controller";

/**
 * Mounted at /api/portal/:token/wishes, behind requirePortal (see app.ts). The customer
 * may hide, show and delete like the admin, except while the invitation is BERAKHIR
 * (docs/features/17-ucapan.md rules 23–24, checked in the service).
 */
export function createWishPortalRouter(): Router {
  const controller = createWishController({ kind: "customer" }, invitationIdFromPortal);
  const router = Router({ mergeParams: true });
  router.get("/", controller.list);
  router.get("/summary", controller.summary);
  router.get("/export.csv", controller.exportCsv);
  router.patch("/:wishId", controller.update);
  router.delete("/:wishId", controller.remove);
  return router;
}
