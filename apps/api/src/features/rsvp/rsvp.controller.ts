import {
  RSVP_NOT_FOUND_MESSAGE,
  listRsvpsQuerySchema,
  type ApiSuccessBody,
  type RsvpListPage,
  type RsvpSubmitResult,
  type RsvpSummary,
} from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { rsvpService, type RsvpActor } from "./rsvp.service";

type InvitationParams = { id: string };
type RsvpParams = { id: string; rsvpId: string };

const uuidSchema = z.uuid();

/** A malformed id can never exist: 404 instead of a database error. */
function uuidParam(value: string | undefined, message: string): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) throw AppError.notFound(message);
  return result.data;
}

const invitationId = (req: Request<InvitationParams>) => uuidParam(req.params.id, "Undangan tidak ditemukan");
const rsvpId = (req: Request<RsvpParams>) => uuidParam(req.params.rsvpId, RSVP_NOT_FOUND_MESSAGE);

/** These routes are mounted under /api/admin (fitur 11 adds the portal ones with a customer actor). */
const ADMIN: RsvpActor = { kind: "admin" };

/** HTTP <-> service only. Endpoint list: docs/features/09-rsvp.md §7. */
export const rsvpController = {
  async submit(req: Request<{ slug: string }>, res: Response<ApiSuccessBody<RsvpSubmitResult>>) {
    res.status(201).json({ data: await rsvpService.submit(req.params.slug, req.body) });
  },

  async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<RsvpListPage>>) {
    const query = listRsvpsQuerySchema.parse(req.query);
    res.json({ data: await rsvpService.list(invitationId(req), query, ADMIN) });
  },

  async summary(req: Request<InvitationParams>, res: Response<ApiSuccessBody<RsvpSummary>>) {
    res.json({ data: await rsvpService.summary(invitationId(req), ADMIN) });
  },

  /** Rule 22: UTF-8 with BOM (toCsv), as a download. */
  async exportCsv(req: Request<InvitationParams>, res: Response) {
    const { filename, content } = await rsvpService.exportCsv(invitationId(req), ADMIN);
    res.set("Cache-Control", "no-store").type("text/csv; charset=utf-8").attachment(filename).send(content);
  },

  async remove(req: Request<RsvpParams>, res: Response) {
    await rsvpService.remove(invitationId(req), rsvpId(req), ADMIN);
    res.status(204).end();
  },
};
