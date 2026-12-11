import { Router } from "express";
import { orderPublicController } from "./order.controller";
import { createOrderRateLimiter } from "./order.rateLimit";

/**
 * Mounted at /api/public, WITHOUT login: the checkout and order page (called from the
 * customer's browser) and the Midtrans webhook. The webhook needs no csrfGuard exception:
 * it is JSON without an Origin header, which the guard lets through.
 */
export function createOrderPublicRouter(): Router {
  const router = Router();
  router.post("/orders", createOrderRateLimiter(), orderPublicController.create);
  router.get("/orders/:token", orderPublicController.get);
  router.post("/orders/:token/check", orderPublicController.check);
  router.post("/orders/:token/simulate", orderPublicController.simulate);
  router.post("/payments/midtrans/notification", orderPublicController.midtransNotification);
  return router;
}
