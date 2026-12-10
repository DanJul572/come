import {
  GUEST_NOT_FOUND_MESSAGE,
  updateWaMessageSchema,
  type ApiSuccessBody,
  type GuestItem,
  type WaMessageDetail,
} from "@come/shared";
import type { Request, Response } from "express";
import { uuidParam, type InvitationIdOf } from "../../shared/lib/invitation-scope";
import { whatsappService, type WhatsappActor } from "./whatsapp.service";

type InvitationParams = { id: string };
type GuestParams = { id: string; guestId: string };

const guestId = (req: Request<GuestParams>) => uuidParam(req.params.guestId, GUEST_NOT_FOUND_MESSAGE);

/**
 * HTTP <-> service only. Endpoint list: docs/features/10-whatsapp.md §7. The admin routes
 * and the portal routes (docs/features/11-portal-customer.md) each make one.
 */
export function createWhatsappController(actor: WhatsappActor, invitationIdOf: InvitationIdOf) {
  const invitationId = (req: Request<InvitationParams>, res: Response) => invitationIdOf(req, res);
  return {
    async getMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
      res.json({ data: await whatsappService.getMessage(invitationId(req, res), actor) });
    },

    async saveMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
      const id = invitationId(req, res);
      const input = updateWaMessageSchema.parse(req.body);
      res.json({ data: await whatsappService.saveMessage(id, input, actor) });
    },

    async resetMessage(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WaMessageDetail>>) {
      res.json({ data: await whatsappService.resetMessage(invitationId(req, res), actor) });
    },

    async markSent(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
      res.json({ data: await whatsappService.setSent(invitationId(req, res), guestId(req), true, actor) });
    },

    async markUnsent(req: Request<GuestParams>, res: Response<ApiSuccessBody<GuestItem>>) {
      res.json({ data: await whatsappService.setSent(invitationId(req, res), guestId(req), false, actor) });
    },
  };
}

export type WhatsappController = ReturnType<typeof createWhatsappController>;
