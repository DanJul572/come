import express, { type Express } from "express";
import helmet from "helmet";
import { createAuthRouter } from "./features/auth";
import { config } from "./shared/lib/config";
import { createAdminSession } from "./shared/lib/session";
import { csrfGuard } from "./shared/middlewares/csrfGuard";
import { apiNotFoundHandler, errorHandler } from "./shared/middlewares/errorHandler";

/**
 * Builds the Express app WITHOUT starting a server. server.ts calls listen();
 * tests pass the app straight to supertest. Middleware order matters and is
 * explained in docs/teknis/00-fondasi.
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
  // Next features: app.use("/api/admin", adminSession, requireAdmin, <admin routers>)

  app.use("/api", apiNotFoundHandler);
  app.use(errorHandler); // must be registered LAST

  return app;
}
