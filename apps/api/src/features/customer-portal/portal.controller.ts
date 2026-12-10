import { PORTAL_SESSION_RENEW_AFTER_MS, type ApiSuccessBody, type PortalInfo, type PortalPinResult } from "@come/shared";
import type { Request, Response } from "express";
import { ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { getPortalContext } from "../../shared/lib/portal-context";
import { clearPortalCookie, setPortalCookie } from "./portal.cookie";
import { isPortalTokenShaped, portalService } from "./portal.service";

type TokenParams = { token: string };

/** IPv4 as is, IPv6 grouped per /56: the same key as the admin login limiter (rule 3). */
function clientIp(req: Request): string {
  return ipKeyGenerator(req.ip ?? "", 56);
}

/** HTTP <-> service only. Endpoint list: docs/features/11-portal-customer.md §7. */
export const portalController = {
  async login(req: Request<TokenParams>, res: Response) {
    const token = req.params.token;
    const session = await portalService.login(token, req.body, clientIp(req));
    setPortalCookie(res, token, session);
    res.status(204).end();
  },

  /** Works without a session: it only clears this portal's cookie in this browser (rule 12). */
  async logout(req: Request<TokenParams>, res: Response) {
    if (!isPortalTokenShaped(req.params.token)) throw AppError.notFound();
    clearPortalCookie(res, req.params.token);
    res.status(204).end();
  },

  /** Behind requirePortal. Renews a cookie older than a day (rule 7). */
  async info(req: Request<TokenParams>, res: Response<ApiSuccessBody<PortalInfo>>) {
    const portal = getPortalContext(res);
    const invitation = await portalService.openInvitation(portal.token);
    const now = Date.now();
    if (now - portal.issuedAt > PORTAL_SESSION_RENEW_AFTER_MS) {
      setPortalCookie(res, portal.token, {
        invitationId: invitation.id,
        pinVersion: invitation.portalPinVersion,
        issuedAt: now,
      });
    }
    res.json({ data: portalService.info(invitation) });
  },
};

const uuidSchema = z.uuid();

/** Admin side: "Buat PIN Baru" in the Akses Customer tab. */
export const portalAdminController = {
  async regeneratePin(req: Request<{ id: string }>, res: Response<ApiSuccessBody<PortalPinResult>>) {
    const id = uuidSchema.safeParse(req.params.id);
    if (!id.success) throw AppError.notFound("Undangan tidak ditemukan");
    res.json({ data: await portalService.regeneratePin(id.data) });
  },
};
