import { MEDIA_RATE_LIMITED_MESSAGE, MEDIA_UPLOADS_PER_MINUTE } from "@come/shared";
import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";
import { getCurrentAdmin } from "../auth";

/**
 * Rule 7: 60 uploads per minute PER ADMIN (the id from the session, not the IP, so
 * admins behind one office IP do not share a limit). In memory, like the login limiter:
 * fine for one API process. A factory, so each app instance (each test file) starts at 0.
 */
export function createUploadRateLimiter(): RequestHandler {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: MEDIA_UPLOADS_PER_MINUTE,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (_req, res) => getCurrentAdmin(res).id,
    handler: (_req, _res, next) => {
      next(AppError.rateLimited(MEDIA_RATE_LIMITED_MESSAGE));
    },
  });
}
