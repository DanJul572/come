import {
  RSVP_NOT_FOUND_MESSAGE,
  listRsvpsQuerySchema,
  type ApiSuccessBody,
  type RsvpListPage,
  type RsvpSubmitResult,
  type RsvpSummary,
} from "@come/shared";
import type { Request, Response } from "express";
import { uuidParam, type InvitationIdOf } from "../../shared/lib/invitation-scope";
import { rsvpService, type RsvpActor } from "./rsvp.service";

type InvitationParams = { id: string };
type RsvpParams = { id: string; rsvpId: string };

const rsvpId = (req: Request<RsvpParams>) => uuidParam(req.params.rsvpId, RSVP_NOT_FOUND_MESSAGE);

/** The RSVP form of the public invitation page (no login). */
export const rsvpPublicController = {
  async submit(req: Request<{ slug: string }>, res: Response<ApiSuccessBody<RsvpSubmitResult>>) {
    res.status(201).json({ data: await rsvpService.submit(req.params.slug, req.body) });
  },
};

/**
 * HTTP <-> service only. Endpoint list: docs/features/09-rsvp.md §7. The admin routes
 * and the portal routes (docs/features/11-portal-customer.md, no DELETE) each make one.
 */
export function createRsvpController(actor: RsvpActor, invitationIdOf: InvitationIdOf) {
  const invitationId = (req: Request<InvitationParams>, res: Response) => invitationIdOf(req, res);
  return {
    async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<RsvpListPage>>) {
      const query = listRsvpsQuerySchema.parse(req.query);
      res.json({ data: await rsvpService.list(invitationId(req, res), query, actor) });
    },

    async summary(req: Request<InvitationParams>, res: Response<ApiSuccessBody<RsvpSummary>>) {
      res.json({ data: await rsvpService.summary(invitationId(req, res), actor) });
    },

    /** Rule 22: UTF-8 with BOM (toCsv), as a download. */
    async exportCsv(req: Request<InvitationParams>, res: Response) {
      const { filename, content } = await rsvpService.exportCsv(invitationId(req, res), actor);
      res.set("Cache-Control", "no-store").type("text/csv; charset=utf-8").attachment(filename).send(content);
    },

    async remove(req: Request<RsvpParams>, res: Response) {
      await rsvpService.remove(invitationId(req, res), rsvpId(req), actor);
      res.status(204).end();
    },
  };
}
