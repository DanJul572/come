import { Router } from "express";
import { templateController } from "./template.controller";

/**
 * Mounted at /api/public, WITHOUT login: the catalog of the landing page
 * (docs/features/14-landing-katalog.md §7). Never cached, so the admin's price and
 * active changes show at once (rule 8).
 */
export function createTemplatePublicRouter(): Router {
  const router = Router();
  router.get("/templates", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }, templateController.catalog);
  return router;
}
