import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors/AppError";

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 5;

/**
 * Max 5 FAILED logins per (IP + email) in 15 minutes (docs/features/01-auth-admin.md §5).
 *
 * - The key combines IP and email: one attacker cannot lock out every admin, and one
 *   admin mistyping their password does not block colleagues on the same office IP.
 * - skipSuccessfulRequests: a successful login does not count, so normal use never
 *   hits the limit.
 * - ipKeyGenerator groups an IPv6 address by its /56 subnet; otherwise an attacker
 *   could rotate through the billions of addresses a single IPv6 user owns.
 * - Created by a factory (not at module level) so each app instance, e.g. each test
 *   file, gets its own fresh counter.
 * - The in-memory counter is fine for ONE API process (docs/01-arsitektur.md §6).
 *   Running several processes would need a shared store (Redis/PostgreSQL).
 */
export function createLoginRateLimiter(): RequestHandler {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit: MAX_FAILED_ATTEMPTS,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => {
      const rawEmail: unknown = req.body?.email;
      const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
      return `${ipKeyGenerator(req.ip ?? "")}|${email}`;
    },
    handler: (_req, _res, next) => {
      next(AppError.rateLimited("Terlalu banyak percobaan login. Coba lagi dalam 15 menit."));
    },
  });
}
