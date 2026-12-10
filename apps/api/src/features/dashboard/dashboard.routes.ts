import { Router } from "express";
import { dashboardController } from "./dashboard.controller";

/**
 * Mounted at /api/admin/dashboard. requireAdmin is applied once for all of
 * /api/admin in app.ts, so the routes here are admin-only already.
 */
export function createDashboardRouter(): Router {
  const router = Router();
  router.get("/summary", dashboardController.summary);
  return router;
}
