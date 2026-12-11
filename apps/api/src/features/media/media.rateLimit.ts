import { MEDIA_RATE_LIMITED_MESSAGE, MEDIA_UPLOADS_PER_MINUTE } from "@come/shared";
import type { Request, RequestHandler, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";
import { getPortalContext } from "../../shared/lib/portal-context";
import { getCurrentAdmin } from "../auth";

/**
 * Rule 7: 60 uploads per minute PER ADMIN (the id from the session, not the IP, so
 * admins behind one office IP do not share a limit). In memory, like the login limiter:
 * fine for one API process. A factory, so each app instance (each test file) starts at 0.
 */
export function createUploadRateLimiter(): RequestHandler {
  return uploadLimiter((_req, res) => getCurrentAdmin(res).id);
}

/**
 * The portal's uploads (docs/features/15-konten-customer.md rule 6): the same 60 per
 * minute, per invitation, so all devices of one customer share the limit.
 */
export function createPortalUploadRateLimiter(): RequestHandler {
  return uploadLimiter((_req, res) => `portal:${getPortalContext(res).invitationId}`);
}

function uploadLimiter(keyGenerator: (req: Request, res: Response) => string): RequestHandler {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: MEDIA_UPLOADS_PER_MINUTE,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator,
    handler: (_req, _res, next) => {
      next(AppError.rateLimited(MEDIA_RATE_LIMITED_MESSAGE));
    },
  });
}
