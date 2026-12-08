import express, { Router, type Express } from "express";
import helmet from "helmet";
import { createAuthRouter, requireAdmin } from "./features/auth";
import { createCategoryRouter } from "./features/category";
import { createCategoryDemoRouter, createInvitationRouter } from "./features/invitation";
import { createTemplateRouter } from "./features/template";
import { config } from "./shared/lib/config";
import { createAdminSession } from "./shared/lib/session";
import { csrfGuard } from "./shared/middlewares/csrfGuard";
import { apiNotFoundHandler, errorHandler } from "./shared/middlewares/errorHandler";

/**
 * Builds the Express app WITHOUT starting a server. server.ts calls listen();
 * tests pass the app straight to supertest. Middleware order matters.
 */
export function createApp(): Express {
  const app = express();

  // Behind Nginx the real client IP is in X-Forwarded-For. Trusting exactly N proxies
  // makes req.ip correct (needed by the rate limiter) without letting clients spoof it.
  app.set("trust proxy", config.TRUST_PROXY);

  app.use(helmet()); // safe default security headers (and removes X-Powered-By)
  app.use(csrfGuard(config.appOrigin)); // before body parsing: reject early, parse less
  app.use(express.json({ limit: "100kb" })); // JSON bodies only; big uploads use multipart (fitur 05)

  app.get("/api/health", (_req, res) => {
    res.json({ data: { status: "ok" } });
  });

  const adminSession = createAdminSession();
  app.use("/api/auth", adminSession, createAuthRouter());
  app.use("/api/admin", adminSession, requireAdmin, createAdminRouter());

  app.use("/api", apiNotFoundHandler);
  app.use(errorHandler); // must be registered LAST

  return app;
}

/**
 * Every endpoint under /api/admin. requireAdmin runs once in front of this router,
 * so a feature router mounted here can never be left unprotected by mistake.
 */
function createAdminRouter(): Router {
  const router = Router();
  router.use("/categories", createCategoryDemoRouter(), createCategoryRouter());
  router.use("/templates", createTemplateRouter());
  router.use("/invitations", createInvitationRouter());
  return router;
}
