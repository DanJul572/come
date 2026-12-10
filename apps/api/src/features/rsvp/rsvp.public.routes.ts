import { Router } from "express";
import { rsvpPublicController } from "./rsvp.controller";
import { createRsvpRateLimiter } from "./rsvp.rateLimit";

/**
 * Mounted at /api/public, WITHOUT login, next to the invitation pages. Unlike those, this
 * endpoint is called straight from the guest's browser, so the API sees the guest's IP
 * and limits it itself (docs/features/09-rsvp.md rule 6).
 */
export function createRsvpPublicRouter(): Router {
  const router = Router();
  router.post("/invitations/:slug/rsvp", createRsvpRateLimiter(), rsvpPublicController.submit);
  return router;
}
