import { PAYMENT_NOT_FOUND_MESSAGE, type ApiSuccessBody, type PaymentItem, type PaymentList } from "@come/shared";
import type { Request, Response } from "express";
import { invitationIdFromAdminUrl, uuidParam } from "../../shared/lib/invitation-scope";
import { getCurrentAdmin } from "../auth";
import { paymentInputSchema } from "./payment.schema";
import { paymentService } from "./payment.service";

type InvitationParams = { id: string };
type PaymentParams = { id: string; paymentId: string };

const paymentId = (req: Request<PaymentParams>) => uuidParam(req.params.paymentId, PAYMENT_NOT_FOUND_MESSAGE);

/** HTTP <-> service only. Endpoint list: docs/features/12-pembayaran.md §7. */
export const paymentController = {
  async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<PaymentList>>) {
    res.json({ data: await paymentService.list(invitationIdFromAdminUrl(req, res)) });
  },

  async create(req: Request<InvitationParams>, res: Response<ApiSuccessBody<PaymentItem>>) {
    const invitationId = invitationIdFromAdminUrl(req, res);
    const input = paymentInputSchema.parse(req.body);
    res.status(201).json({ data: await paymentService.create(invitationId, input, getCurrentAdmin(res).id) });
  },

  async update(req: Request<PaymentParams>, res: Response<ApiSuccessBody<PaymentItem>>) {
    const invitationId = invitationIdFromAdminUrl(req, res);
    const id = paymentId(req);
    const input = paymentInputSchema.parse(req.body);
    res.json({ data: await paymentService.update(invitationId, id, input, getCurrentAdmin(res).id) });
  },

  async remove(req: Request<PaymentParams>, res: Response) {
    await paymentService.remove(invitationIdFromAdminUrl(req, res), paymentId(req));
    res.status(204).end();
  },
};
