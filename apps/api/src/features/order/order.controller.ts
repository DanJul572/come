import {
  createOrderSchema,
  listOrdersQuerySchema,
  simulateOrderSchema,
  type AdminOrderPage,
  type ApiSuccessBody,
  type OrderCreated,
  type PublicOrder,
} from "@come/shared";
import type { Request, Response } from "express";
import { orderService } from "./order.service";

type TokenParams = { token: string };

/** HTTP <-> service only. Endpoint list: docs/features/16-pemesanan-online.md §7. */
export const orderPublicController = {
  async create(req: Request, res: Response<ApiSuccessBody<OrderCreated>>) {
    const input = createOrderSchema.parse(req.body);
    res.status(201).json({ data: await orderService.checkout(input) });
  },

  async get(req: Request<TokenParams>, res: Response<ApiSuccessBody<PublicOrder>>) {
    res.json({ data: await orderService.get(req.params.token) });
  },

  async check(req: Request<TokenParams>, res: Response<ApiSuccessBody<PublicOrder>>) {
    res.json({ data: await orderService.check(req.params.token) });
  },

  async simulate(req: Request<TokenParams>, res: Response<ApiSuccessBody<PublicOrder>>) {
    const input = simulateOrderSchema.parse(req.body);
    res.json({ data: await orderService.simulate(req.params.token, input) });
  },

  async midtransNotification(req: Request, res: Response<ApiSuccessBody<{ received: true }>>) {
    await orderService.notification(req.body);
    res.json({ data: { received: true } });
  },
};

export const orderAdminController = {
  async list(req: Request, res: Response<ApiSuccessBody<AdminOrderPage>>) {
    res.json({ data: await orderService.list(listOrdersQuerySchema.parse(req.query)) });
  },
};
