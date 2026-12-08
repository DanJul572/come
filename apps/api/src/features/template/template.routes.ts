import { Router } from "express";
import { templateController } from "./template.controller";

/**
 * Mounted at /api/admin/templates. requireAdmin is applied once for all of
 * /api/admin in app.ts, so the routes here are admin-only already.
 */
export function createTemplateRouter(): Router {
  const router = Router();
  router.get("/", templateController.list);
  router.put("/:slug", templateController.update);
  return router;
}
