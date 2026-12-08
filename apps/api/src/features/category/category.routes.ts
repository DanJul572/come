import { Router } from "express";
import { categoryController } from "./category.controller";

/**
 * Mounted at /api/admin/categories. requireAdmin is applied once for all of
 * /api/admin in app.ts, so the routes here are admin-only already.
 */
export function createCategoryRouter(): Router {
  const router = Router();
  router.get("/", categoryController.list);
  router.get("/:code", categoryController.detail);
  router.put("/:code/wa-message", categoryController.updateWaMessage);
  return router;
}
