import type { Router } from "express";
import { invitationIdFromPortal } from "../../shared/lib/invitation-scope";
import { whatsappRoutes } from "./whatsapp.admin.routes";
import { createWhatsappController } from "./whatsapp.controller";

/**
 * Mounted at /api/portal/:token, behind requirePortal (see app.ts). The customer changes
 * the message and marks guests while AKTIF, and only looks while BERAKHIR.
 */
export function createWhatsappPortalRouter(): Router {
  return whatsappRoutes(createWhatsappController({ kind: "customer" }, invitationIdFromPortal));
}
