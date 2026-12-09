import { Router } from "express";
import { musicController } from "./music.controller";

/**
 * Mounted at /api/admin/music. requireAdmin is applied once for all of
 * /api/admin in app.ts, so the routes here are admin-only already.
 */
export function createMusicRouter(): Router {
  const router = Router();
  router.get("/", musicController.list);
  router.post("/", musicController.create);
  router.put("/:id", musicController.update);
  router.delete("/:id", musicController.remove);
  return router;
}
