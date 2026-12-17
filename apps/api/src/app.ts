import express, { Router, type Express } from "express";
import helmet from "helmet";
import { createAuthRouter, requireAdmin } from "./features/auth";
import { createCategoryRouter } from "./features/category";
import {
  createPortalAdminRouter,
  createPortalAuthRouter,
  createPortalInfoRouter,
  requirePortal,
} from "./features/customer-portal";
import { createDashboardRouter } from "./features/dashboard";
import { createGuestAdminRouter, createGuestPortalRouter } from "./features/guest";
import { createCategoryDemoRouter, createInvitationPortalRouter, createInvitationRouter } from "./features/invitation";
import { createMediaPortalRouter, createMediaRouter } from "./features/media";
import { createMusicPortalRouter, createMusicRouter } from "./features/music";
import { createOrderAdminRouter, createOrderPublicRouter } from "./features/order";
import { createPaymentRouter } from "./features/payment";
import { createPublicInvitationRouter } from "./features/public-invitation";
import { createRsvpAdminRouter, createRsvpPortalRouter, createRsvpPublicRouter } from "./features/rsvp";
import { createTemplatePublicRouter, createTemplateRouter } from "./features/template";
import { createWhatsappAdminRouter, createWhatsappPortalRouter } from "./features/whatsapp";
import { createWishAdminRouter, createWishPortalRouter, createWishPublicRouter } from "./features/wish";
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

  // Uploaded images, until Nginx serves them (docs/features/05-media.md rule 10). File
  // names are unique, so they can be cached forever. Dot-files (unfinished uploads) are
  // never served; an unknown file is a plain 404, not the JSON API error.
  if (config.serveUploads) {
    app.use(
      "/uploads",
      express.static(config.uploadDir, { immutable: true, maxAge: "365d", index: false, dotfiles: "ignore" }),
      (_req: express.Request, res: express.Response) => {
        res.status(404).end();
      },
    );
  }

  app.get("/api/health", (_req, res) => {
    res.json({ data: { status: "ok" } });
  });

  // Invitation pages (fitur 07), the RSVP form (fitur 09), the wishes (fitur 17) and the
  // landing page's catalog (fitur 14): no login, no session.
  app.use(
    "/api/public",
    createPublicInvitationRouter(),
    createRsvpPublicRouter(),
    createWishPublicRouter(),
    createTemplatePublicRouter(),
    createOrderPublicRouter(),
  );

  const adminSession = createAdminSession();
  app.use("/api/auth", adminSession, createAuthRouter());
  app.use("/api/admin", adminSession, requireAdmin, createAdminRouter());

  // Customer portal (fitur 11): its own signed cookie, no admin session. Login and logout
  // first; every other path needs the portal session.
  app.use("/api/portal/:token", createPortalAuthRouter(), requirePortal, createPortalRouter());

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
  router.use("/dashboard", createDashboardRouter());
  router.use("/templates", createTemplateRouter());
  // Before the guest router: /invitations/:id/{wa-message, guests/:guestId/sent} (fitur 10).
  router.use("/invitations/:id", createWhatsappAdminRouter());
  router.use("/invitations/:id/guests", createGuestAdminRouter());
  router.use("/invitations/:id/rsvps", createRsvpAdminRouter());
  router.use("/invitations/:id/wishes", createWishAdminRouter());
  router.use("/invitations/:id/payments", createPaymentRouter());
  router.use("/invitations/:id/portal", createPortalAdminRouter());
  router.use("/invitations", createInvitationRouter());
  router.use("/media", createMediaRouter());
  router.use("/music", createMusicRouter());
  router.use("/orders", createOrderAdminRouter());
  return router;
}

/**
 * Every endpoint under /api/portal/:token after requirePortal. The guest, RSVP, wishes and
 * WhatsApp features serve the customer with their own portal routes
 * (docs/features/11-portal-customer.md §7).
 */
function createPortalRouter(): Router {
  const router = Router({ mergeParams: true });
  router.use(createPortalInfoRouter());
  // Before the guest router: /guests/:guestId/sent belongs to WhatsApp.
  router.use(createWhatsappPortalRouter());
  router.use("/guests", createGuestPortalRouter());
  router.use("/rsvps", createRsvpPortalRouter());
  router.use("/wishes", createWishPortalRouter());
  // Fitur 15: content, settings, music choices and uploads of the customer.
  router.use(createInvitationPortalRouter());
  router.use("/music", createMusicPortalRouter());
  router.use("/media", createMediaPortalRouter());
  return router;
}
