import { ORDER_LIMIT_PER_HOUR, ORDER_RATE_LIMITED_MESSAGE } from "@come/shared";
import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";

/**
 * docs/features/16-pemesanan-online.md rule 2: 10 new orders per hour per IP, so the
 * checkout cannot be used to flood the gateway. In memory, like the other limiters. A
 * factory, so each app instance (each test file) starts at 0.
 */
export function createOrderRateLimiter(): RequestHandler {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: ORDER_LIMIT_PER_HOUR,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
    handler: (_req, _res, next) => {
      next(AppError.rateLimited(ORDER_RATE_LIMITED_MESSAGE));
    },
  });
}
