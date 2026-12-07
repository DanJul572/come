import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const ALLOWED_BODY_TYPES = ["application/json", "multipart/form-data"];

/**
 * Second layer against CSRF (the first is the SameSite=Lax cookie).
 *
 * 1. Origin check: browsers always attach the Origin header to cross-site
 *    POST/PUT/DELETE requests. If it is present and is not our frontend, reject.
 *    A missing Origin is allowed: non-browser clients (curl, server-side fetch)
 *    do not send it, and they cannot ride on a victim's browser cookies anyway.
 * 2. Content-Type check: an HTML <form> on another site can only send
 *    form-urlencoded/multipart/text-plain bodies. Requiring JSON blocks those
 *    "simple" requests. Multipart is allowed for file uploads (fitur 05).
 */
export function csrfGuard(allowedOrigin: string): RequestHandler {
  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }

    const origin = req.get("origin");
    if (origin !== undefined && origin !== allowedOrigin) {
      throw AppError.forbidden("Origin tidak diizinkan");
    }

    // An empty body is fine (e.g. POST /logout). "Content-Length: 0" must count as empty:
    // browsers send it for a bodiless fetch POST, while req.is() would treat it as a body
    // without a Content-Type and reject it.
    const contentLength = Number(req.get("content-length") ?? 0);
    const hasBody = contentLength > 0 || req.get("transfer-encoding") !== undefined;
    if (hasBody && !req.is(ALLOWED_BODY_TYPES)) {
      throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Content-Type harus application/json");
    }

    next();
  };
}
