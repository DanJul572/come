import {
  GUEST_IMPORT_FILE_REQUIRED_MESSAGE,
  GUEST_IMPORT_NOT_CSV_MESSAGE,
  GUEST_IMPORT_TEMPLATE_FILENAME,
  GUEST_IMPORT_TEMPLATE_ROWS,
  GUEST_NOT_FOUND_MESSAGE,
  toCsv,
  type ApiSuccessBody,
  type GuestBulkDeleteResult,
  type GuestImportResult,
  type GuestItem,
  type GuestListPage,
} from "@come/shared";
import type { Request, Response } from "express";
import { AppError } from "../../shared/errors/AppError";
import { uuidParam, type InvitationIdOf } from "../../shared/lib/invitation-scope";
import { bulkDeleteGuestsSchema, guestInputSchema, listGuestsQuerySchema } from "./guest.schema";
import { guestService, type GuestActor } from "./guest.service";

type InvitationParams = { id: string };
type GuestParams = { id: string; guestId: string };

const guestId = (req: Request<GuestParams>) => uuidParam(req.params.guestId, GUEST_NOT_FOUND_MESSAGE);

/**
 * HTTP <-> service only. Endpoint list: docs/features/08-tamu.md §7. The admin routes
 * and the portal routes (docs/features/11-portal-customer.md) each make one, with their
 * own actor and their own way to find the invitation.
 */
export function createGuestController(actor: GuestActor, invitationIdOf: InvitationIdOf) {
  const invitationId = (req: Request<InvitationParams>, res: Response) => invitationIdOf(req, res);
  return {
    async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestListPage>>) {
      const query = listGuestsQuerySchema.parse(req.query);
      res.json({ data: await guestService.list(invitationId(req, res), query, actor) });
    },

    async create(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestItem>>) {
      const id = invitationId(req, res);
      const input = guestInputSchema.parse(req.body);
      res.status(201).json({ data: await guestService.create(id, input, actor) });
    },

    async update(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
      const id = invitationId(req, res);
      const gid = guestId(req);
      const input = guestInputSchema.parse(req.body);
      res.json({ data: await guestService.update(id, gid, input, actor) });
    },

    async remove(req: Request<GuestParams>, res: Response) {
      await guestService.remove(invitationId(req, res), guestId(req), actor);
      res.status(204).end();
    },

    async bulkDelete(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestBulkDeleteResult>>) {
      const id = invitationId(req, res);
      const input = bulkDeleteGuestsSchema.parse(req.body);
      res.json({ data: await guestService.bulkDelete(id, input, actor) });
    },

    async importCsv(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestImportResult>>) {
      const id = invitationId(req, res);
      if (!req.file) throw AppError.invalidField("file", GUEST_IMPORT_FILE_REQUIRED_MESSAGE);
      if (!/\.csv$/i.test(req.file.originalname)) throw AppError.invalidField("file", GUEST_IMPORT_NOT_CSV_MESSAGE);
      res.json({ data: await guestService.importCsv(id, req.file.buffer, actor) });
    },

    /** Rule 17: UTF-8 with BOM so Excel shows it correctly. */
    async importTemplate(req: Request<InvitationParams>, res: Response) {
      await guestService.assertCanImport(invitationId(req, res), actor);
      res
        .type("text/csv; charset=utf-8")
        .attachment(GUEST_IMPORT_TEMPLATE_FILENAME)
        .send(toCsv(GUEST_IMPORT_TEMPLATE_ROWS));
    },
  };
}

export type GuestController = ReturnType<typeof createGuestController>;
