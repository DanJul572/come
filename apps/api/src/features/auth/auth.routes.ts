import { Router } from "express";
import { authController } from "./auth.controller";
import { requireAdmin } from "./auth.middleware";
import { createLoginRateLimiter } from "./auth.rateLimit";

/** Mounted at /api/auth. Endpoint list: docs/features/01-auth-admin.md §7. */
export function createAuthRouter(): Router {
  const router = Router();
  router.post("/login", createLoginRateLimiter(), authController.login);
  router.post("/logout", authController.logout);
  router.get("/me", requireAdmin, authController.me);
  router.put("/password", requireAdmin, authController.changePassword);
  return router;
}
