import { WISH_LIST_REQUESTS_PER_MINUTE, WISH_RATE_LIMITED_MESSAGE, WISH_SUBMITS_PER_MINUTE } from "@come/shared";
import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";

/**
 * docs/features/17-ucapan.md rules 9 and 16, the same way as the RSVP form: per IP (an
 * IPv6 address grouped by its /56 subnet), in memory, one counter per app instance.
 * Needs TRUST_PROXY behind Nginx, or every guest has Nginx's IP (docs/01-arsitektur.md §5).
 */
function limiter(limit: number, key: (req: Parameters<RequestHandler>[0]) => string): RequestHandler {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: key,
    handler: (_req, _res, next) => {
      next(AppError.rateLimited(WISH_RATE_LIMITED_MESSAGE));
    },
  });
}

/** Rule 9: 5 wishes per minute per IP + invitation, so guests behind one CGNAT IP of other invitations never share it. */
export function createWishSubmitRateLimiter(): RequestHandler {
  return limiter(WISH_SUBMITS_PER_MINUTE, (req) => `${ipKeyGenerator(req.ip ?? "")}|${String(req.params["slug"] ?? "")}`);
}

/** Rule 16: 60 next pages per minute per IP, over every invitation and preview. */
export function createWishListRateLimiter(): RequestHandler {
  return limiter(WISH_LIST_REQUESTS_PER_MINUTE, (req) => ipKeyGenerator(req.ip ?? ""));
}
