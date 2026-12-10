import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../errors/AppError";
import { getPortalContext } from "./portal-context";

/**
 * Where the invitation id of a request comes from: the admin URL (/invitations/:id/…) or
 * the portal token that requirePortal resolved. Lets one controller serve both the admin
 * and the portal routes of a feature (docs/01-arsitektur.md: one service, two route files).
 */
export type InvitationIdOf = (req: Request<Record<string, string>>, res: Response) => string;

const uuidSchema = z.uuid();

/** A malformed id can never exist: 404 instead of a database error. */
export function uuidParam(value: string | undefined, message: string): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) throw AppError.notFound(message);
  return result.data;
}

export const invitationIdFromAdminUrl: InvitationIdOf = (req) => uuidParam(req.params["id"], "Undangan tidak ditemukan");

export const invitationIdFromPortal: InvitationIdOf = (_req, res) => getPortalContext(res).invitationId;
