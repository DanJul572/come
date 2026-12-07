import type { RequestHandler, Response } from "express";
import { AppError } from "../../shared/errors/AppError";
import { destroySession } from "../../shared/lib/session";
import { authService } from "./auth.service";
import type { AdminProfile } from "./auth.types";

/**
 * Guards every admin-only endpoint. A session cookie alone is not trusted: the admin
 * is re-read from the database on each request, so a deactivated admin is locked out
 * immediately, even with a session that has not expired yet.
 *
 * Lives in the auth feature (not shared/middlewares) because it depends on authService;
 * shared code must never import from a feature.
 */
export const requireAdmin: RequestHandler = async (req, res, next) => {
  const adminId = req.session.adminId;
  if (!adminId) throw AppError.unauthenticated();

  const admin = await authService.getActiveAdmin(adminId);
  if (!admin) {
    await destroySession(req); // stale session (admin deleted/deactivated): clean it up
    throw AppError.unauthenticated();
  }

  res.locals.admin = admin;
  next();
};

/** Typed access to the admin set by requireAdmin. Throws if used on an unguarded route (a bug). */
export function getCurrentAdmin(res: Response): AdminProfile {
  const admin = res.locals.admin;
  if (!admin) throw new Error("getCurrentAdmin() called on a route without requireAdmin");
  return admin;
}
