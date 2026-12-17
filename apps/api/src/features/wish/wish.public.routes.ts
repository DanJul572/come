import { Router } from "express";
import { wishPublicController } from "./wish.controller";
import { createWishListRateLimiter, createWishSubmitRateLimiter } from "./wish.rateLimit";

/**
 * Mounted at /api/public, WITHOUT login. Like the RSVP form, these are called straight
 * from the guest's browser, so the API sees the guest's IP and limits it itself
 * (docs/features/17-ucapan.md rules 9 and 16). The first page of the list comes with the
 * invitation page; these only serve the form and the next pages.
 */
export function createWishPublicRouter(): Router {
  const router = Router();
  const listLimiter = createWishListRateLimiter();
  // The list changes with every new wish: never cached.
  router.use(["/invitations/:slug/wishes", "/preview/:token/wishes"], (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.post("/invitations/:slug/wishes", createWishSubmitRateLimiter(), wishPublicController.submit);
  router.get("/invitations/:slug/wishes", listLimiter, wishPublicController.page);
  router.get("/preview/:token/wishes", listLimiter, wishPublicController.previewPage);
  return router;
}
