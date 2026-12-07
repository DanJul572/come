import type { AdminProfile, ApiSuccessBody } from "@come/shared";
import type { Request, Response } from "express";
import {
  ADMIN_SESSION_COOKIE,
  adminSessionCookieOptions,
  destroySession,
  regenerateSession,
} from "../../shared/lib/session";
import { getCurrentAdmin } from "./auth.middleware";
import { changePasswordSchema, loginSchema } from "./auth.schema";
import { authService } from "./auth.service";

/**
 * Controllers only translate HTTP <-> service: read & validate the request, call the
 * service, write the response. Validation happens here with schema.parse() (not in a
 * separate middleware) so `input` gets its exact TypeScript type without any cast.
 */
export const authController = {
  async login(req: Request, res: Response<ApiSuccessBody<AdminProfile>>) {
    const input = loginSchema.parse(req.body);
    const admin = await authService.login(input);

    // New session id after login prevents "session fixation": an id the attacker
    // managed to plant in the browser before login becomes worthless.
    await regenerateSession(req);
    req.session.adminId = admin.id;

    res.json({ data: admin });
  },

  async logout(req: Request, res: Response) {
    await destroySession(req);
    res.clearCookie(ADMIN_SESSION_COOKIE, adminSessionCookieOptions);
    res.status(204).end();
  },

  me(_req: Request, res: Response<ApiSuccessBody<AdminProfile>>) {
    res.json({ data: getCurrentAdmin(res) });
  },

  async changePassword(req: Request, res: Response) {
    const input = changePasswordSchema.parse(req.body);
    await authService.changePassword(getCurrentAdmin(res).id, input, req.sessionID);
    res.status(204).end();
  },
};
