import { Router } from "express";
import { paymentController } from "./payment.controller";

/**
 * Mounted at /api/admin/invitations/:id/payments (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path. Admin only: there are no
 * portal or public payment routes (rule 15).
 */
export function createPaymentRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/", paymentController.list);
  router.post("/", paymentController.create);
  router.put("/:paymentId", paymentController.update);
  router.delete("/:paymentId", paymentController.remove);
  return router;
}
