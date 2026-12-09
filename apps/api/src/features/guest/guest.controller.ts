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
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { bulkDeleteGuestsSchema, guestInputSchema, listGuestsQuerySchema } from "./guest.schema";
import { guestService, type GuestActor } from "./guest.service";

type InvitationParams = { id: string };
type GuestParams = { id: string; guestId: string };

const uuidSchema = z.uuid();

/** A malformed id can never exist: 404 instead of a database error. */
function uuidParam(value: string | undefined, message: string): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) throw AppError.notFound(message);
  return result.data;
}

const invitationId = (req: Request<InvitationParams>) => uuidParam(req.params.id, "Undangan tidak ditemukan");
const guestId = (req: Request<GuestParams>) => uuidParam(req.params.guestId, GUEST_NOT_FOUND_MESSAGE);

/** These routes are mounted under /api/admin (fitur 11 adds the portal ones with a customer actor). */
const ADMIN: GuestActor = { kind: "admin" };

/** HTTP <-> service only. Endpoint list: docs/features/08-tamu.md §7. */
export const guestController = {
  async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestListPage>>) {
    const query = listGuestsQuerySchema.parse(req.query);
    res.json({ data: await guestService.list(invitationId(req), query, ADMIN) });
  },

  async create(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestItem>>) {
    const id = invitationId(req);
    const input = guestInputSchema.parse(req.body);
    res.status(201).json({ data: await guestService.create(id, input, ADMIN) });
  },

  async update(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
    const id = invitationId(req);
    const gid = guestId(req);
    const input = guestInputSchema.parse(req.body);
    res.json({ data: await guestService.update(id, gid, input, ADMIN) });
  },

  async remove(req: Request<GuestParams>, res: Response) {
    await guestService.remove(invitationId(req), guestId(req), ADMIN);
    res.status(204).end();
  },

  async bulkDelete(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestBulkDeleteResult>>) {
    const id = invitationId(req);
    const input = bulkDeleteGuestsSchema.parse(req.body);
    res.json({ data: await guestService.bulkDelete(id, input, ADMIN) });
  },

  async importCsv(req: Request<InvitationParams>, res: Response<ApiSuccessBody<GuestImportResult>>) {
    const id = invitationId(req);
    if (!req.file) throw AppError.invalidField("file", GUEST_IMPORT_FILE_REQUIRED_MESSAGE);
    if (!/\.csv$/i.test(req.file.originalname)) throw AppError.invalidField("file", GUEST_IMPORT_NOT_CSV_MESSAGE);
    res.json({ data: await guestService.importCsv(id, req.file.buffer, ADMIN) });
  },

  /** Rule 17: UTF-8 with BOM so Excel shows it correctly. */
  async importTemplate(req: Request<InvitationParams>, res: Response) {
    await guestService.assertCanImport(invitationId(req), ADMIN);
    res
      .type("text/csv; charset=utf-8")
      .attachment(GUEST_IMPORT_TEMPLATE_FILENAME)
      .send(toCsv(GUEST_IMPORT_TEMPLATE_ROWS));
  },
};
