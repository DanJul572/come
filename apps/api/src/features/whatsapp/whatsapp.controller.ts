import {
  GUEST_NOT_FOUND_MESSAGE,
  updateWaMessageSchema,
  type ApiSuccessBody,
  type GuestItem,
  type WaMessageDetail,
} from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { whatsappService, type WhatsappActor } from "./whatsapp.service";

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
const ADMIN: WhatsappActor = { kind: "admin" };

/** HTTP <-> service only. Endpoint list: docs/features/10-whatsapp.md §7. */
export const whatsappController = {
  async getMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
    res.json({ data: await whatsappService.getMessage(invitationId(req), ADMIN) });
  },

  async saveMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
    const id = invitationId(req);
    const input = updateWaMessageSchema.parse(req.body);
    res.json({ data: await whatsappService.saveMessage(id, input, ADMIN) });
  },

  async resetMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
    res.json({ data: await whatsappService.resetMessage(invitationId(req), ADMIN) });
  },

  async markSent(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
    res.json({ data: await whatsappService.setSent(invitationId(req), guestId(req), true, ADMIN) });
  },

  async markUnsent(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
    res.json({ data: await whatsappService.setSent(invitationId(req), guestId(req), false, ADMIN) });
  },
};
