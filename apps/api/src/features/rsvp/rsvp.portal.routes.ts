import { Router } from "express";
import { invitationIdFromPortal } from "../../shared/lib/invitation-scope";
import { createRsvpController } from "./rsvp.controller";

/**
 * Mounted at /api/portal/:token/rsvps, behind requirePortal (see app.ts). The customer
 * looks and downloads; there is no DELETE (docs/features/09-rsvp.md rule 12).
 */
export function createRsvpPortalRouter(): Router {
  const controller = createRsvpController({ kind: "customer" }, invitationIdFromPortal);
  const router = Router({ mergeParams: true });
  router.get("/", controller.list);
  router.get("/summary", controller.summary);
  router.get("/export.csv", controller.exportCsv);
  return router;
}
