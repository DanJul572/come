import { PORTAL_SESSION_MAX_AGE_MS } from "@come/shared";
import type { CookieOptions, Request, Response } from "express";
import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { config } from "../../shared/lib/config";

/**
 * The portal session cookie (docs/features/11-portal-customer.md rules 6–7): no table, just
 * { invitationId, pinVersion, issuedAt } signed with HMAC-SHA256. A new PIN bumps the
 * invitation's pin version, which ends every cookie issued before it.
 */
export const PORTAL_COOKIE = "come_portal";

export interface PortalSession {
  invitationId: string;
  pinVersion: number;
  /** ms since epoch */
  issuedAt: number;
}

/** A clock that runs a little ahead on another server must not make a fresh cookie invalid. */
const CLOCK_SKEW_MS = 60 * 1000;

let signingKey: Buffer | undefined;
function getSigningKey(): Buffer {
  signingKey ??= Buffer.from(hkdfSync("sha256", config.SESSION_SECRET, "", "come:portal-session:v1", 32));
  return signingKey;
}

function sign(payload: string): Buffer {
  return createHmac("sha256", getSigningKey()).update(payload).digest();
}

export function encodePortalSession(session: PortalSession): string {
  const payload = Buffer.from(
    JSON.stringify({ i: session.invitationId, v: session.pinVersion, t: session.issuedAt }),
  ).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

/** null for anything that is not a cookie we signed, or one older than 30 days. */
export function decodePortalSession(value: string, now: number = Date.now()): PortalSession | null {
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = sign(payload);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const { i, v, t } = parsed as Record<string, unknown>;
  if (typeof i !== "string" || !Number.isInteger(v) || !Number.isInteger(t)) return null;
  const issuedAt = t as number;
  if (issuedAt > now + CLOCK_SKEW_MS || now - issuedAt > PORTAL_SESSION_MAX_AGE_MS) return null;
  return { invitationId: i, pinVersion: v as number, issuedAt };
}

/**
 * The cookie only goes to this portal's own API: /api/portal/abc does not match
 * /api/portal/abcdef, so several portals in one browser stay apart (rule 6).
 */
function cookieOptions(token: string): CookieOptions {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: "lax",
    path: `/api/portal/${token}`,
  };
}

export function setPortalCookie(res: Response, token: string, session: PortalSession): void {
  res.cookie(PORTAL_COOKIE, encodePortalSession(session), {
    ...cookieOptions(token),
    maxAge: PORTAL_SESSION_MAX_AGE_MS,
  });
}

export function clearPortalCookie(res: Response, token: string): void {
  res.clearCookie(PORTAL_COOKIE, cookieOptions(token));
}

/**
 * Every come_portal value in the Cookie header (no cookie-parser: this is the only cookie
 * the API reads by hand). Normally one; the first valid one wins.
 */
export function readPortalSessions(req: Request): PortalSession[] {
  const header = req.get("cookie");
  if (!header) return [];
  const sessions: PortalSession[] = [];
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1 || part.slice(0, index).trim() !== PORTAL_COOKIE) continue;
    let value = part.slice(index + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    try {
      value = decodeURIComponent(value);
    } catch {
      continue;
    }
    const session = decodePortalSession(value);
    if (session) sessions.push(session);
  }
  return sessions;
}
