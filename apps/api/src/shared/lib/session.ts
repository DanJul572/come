import connectPgSimple from "connect-pg-simple";
import type { Request, RequestHandler } from "express";
import session from "express-session";
import { config } from "./config";
import { pool } from "./database";

declare module "express-session" {
  interface SessionData {
    /** Set after a successful admin login. Its presence means "logged in". */
    adminId?: string;
  }
}

export const ADMIN_SESSION_COOKIE = "come_admin_sid";
export const ADMIN_SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Cookie attributes. Also needed when CLEARING the cookie: the browser only removes it if they match. */
export const adminSessionCookieOptions = {
  httpOnly: true, // JavaScript in the page cannot read it, so an XSS bug cannot steal the session.
  secure: config.cookieSecure, // HTTPS only (default: production). Local development runs on plain http.
  sameSite: "lax" as const, // Not sent on cross-site POST/PUT/DELETE: first layer against CSRF.
  path: "/",
};

const PgSessionStore = connectPgSimple(session);

/**
 * Admin session middleware. It is mounted ONLY on /api/auth and /api/admin, so public
 * pages (opened by hundreds of guests) never touch the session table.
 */
export function createAdminSession(): RequestHandler {
  return session({
    name: ADMIN_SESSION_COOKIE,
    secret: config.SESSION_SECRET,
    store: new PgSessionStore({
      pool,
      tableName: "sessions", // created by the Prisma migration, not by connect-pg-simple
      createTableIfMissing: false,
      // Delete expired rows every 15 minutes. Disabled in tests: the interval timer
      // would keep the test process alive.
      pruneSessionInterval: config.isTest ? false : 15 * 60,
    }),
    resave: false, // do not rewrite unchanged sessions on every request
    saveUninitialized: false, // no row and no cookie for visitors who never log in
    rolling: true, // every request extends the 7 days, so active admins stay logged in
    cookie: { ...adminSessionCookieOptions, maxAge: ADMIN_SESSION_MAX_AGE_MS },
  });
}

/** express-session uses callbacks; these wrappers allow async/await in controllers. */
export function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

export function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}
