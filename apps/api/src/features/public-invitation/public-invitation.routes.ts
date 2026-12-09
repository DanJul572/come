import { Router } from "express";
import { publicInvitationController } from "./public-invitation.controller";

/**
 * Mounted at /api/public, WITHOUT login. Called by the Next.js server that renders the
 * invitation pages, so every request comes from the same IP: the per-IP rate limit of
 * these pages belongs in Nginx, which sees the guest's IP (questionnaire 07 A2).
 */
export function createPublicInvitationRouter(): Router {
  const router = Router();
  // Rule 3: the admin saves, the guest refreshes and sees it. Nothing may be cached.
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.get("/invitations/:slug", publicInvitationController.invitation);
  router.get("/preview/:token", publicInvitationController.preview);
  router.get("/demo/:templateSlug", publicInvitationController.demo);
  return router;
}
