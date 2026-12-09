import { RSVP_RATE_LIMITED_MESSAGE, RSVP_SUBMITS_PER_MINUTE } from "@come/shared";
import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";

/**
 * docs/features/09-rsvp.md rule 6: 10 submissions per minute per IP + invitation. Many
 * phones share one public IP (CGNAT), so guests of other invitations never use up each
 * other's quota. ipKeyGenerator groups an IPv6 address by its /56 subnet. Needs
 * TRUST_PROXY behind Nginx, or every guest has Nginx's IP (docs/01-arsitektur.md §5).
 * In memory, like the other limiters: fine for one API process. A factory, so each app
 * instance (each test file) starts at 0.
 */
export function createRsvpRateLimiter(): RequestHandler<{ slug: string }> {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: RSVP_SUBMITS_PER_MINUTE,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}|${String(req.params["slug"] ?? "")}`,
    handler: (_req, _res, next) => {
      next(AppError.rateLimited(RSVP_RATE_LIMITED_MESSAGE));
    },
  });
}
