import { PORTAL_LOGIN_REQUIRED_MESSAGE } from "@come/shared";
import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError";
import { clearPortalCookie, readPortalSessions } from "./portal.cookie";
import { portalService } from "./portal.service";

/**
 * Guards every /api/portal/:token/* endpoint except login and logout (rule 8). The
 * invitation is read again on every request, so a new PIN, a deactivation or the end
 * date takes effect at once. Sets res.locals.portal for the feature routes.
 */
export const requirePortal: RequestHandler<{ token: string }> = async (req, res, next) => {
  const token = req.params.token;
  const invitation = await portalService.openInvitation(token);
  const session = readPortalSessions(req).find((candidate) => portalService.isSessionValid(invitation, candidate));
  if (!session) {
    // A cookie of an old PIN (or none): drop it so the browser stops sending it.
    if (req.get("cookie")?.includes("come_portal=")) clearPortalCookie(res, token);
    throw AppError.unauthenticated(PORTAL_LOGIN_REQUIRED_MESSAGE);
  }
  // Customer data: never kept by a browser or proxy cache.
  res.set("Cache-Control", "no-store");
  res.locals.portal = { invitationId: invitation.id, token, issuedAt: session.issuedAt };
  next();
};
