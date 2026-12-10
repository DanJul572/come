import type { Router } from "express";
import { invitationIdFromPortal } from "../../shared/lib/invitation-scope";
import { guestRoutes } from "./guest.admin.routes";
import { createGuestController } from "./guest.controller";

/**
 * Mounted at /api/portal/:token/guests, behind requirePortal (see app.ts). Same endpoints
 * as the admin; the customer actor applies the status rules 23–24.
 */
export function createGuestPortalRouter(): Router {
  return guestRoutes(createGuestController({ kind: "customer" }, invitationIdFromPortal));
}
