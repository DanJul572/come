import { Router } from "express";
import { orderAdminController } from "./order.controller";

/** Mounted at /api/admin/orders, behind requireAdmin (rule 21: view only). */
export function createOrderAdminRouter(): Router {
  const router = Router();
  router.get("/", orderAdminController.list);
  return router;
}
