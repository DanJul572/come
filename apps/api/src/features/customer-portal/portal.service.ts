import {
  PORTAL_ALL_IPS_LOCK_MS,
  PORTAL_ALL_IPS_WINDOW_MS,
  PORTAL_FAILURE_WINDOW_MS,
  PORTAL_LOCKED_ALL_IPS_MESSAGE,
  PORTAL_LOCKED_MESSAGE,
  PORTAL_LOCK_MS,
  PORTAL_MAX_FAILED_ATTEMPTS,
  PORTAL_MAX_FAILED_ATTEMPTS_ALL_IPS,
  PORTAL_NOT_ACTIVATED_MESSAGE,
  PORTAL_NOT_FOUND_MESSAGE,
  getEffectiveStatus,
  getPortalAccessLevel,
  portalInvalidPinMessage,
  portalLoginSchema,
  type PortalInfo,
  type PortalLoginErrorMeta,
  type PortalPinResult,
} from "@come/shared";
import { timingSafeEqual } from "node:crypto";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { decryptPin, encryptPin, generatePin } from "../../shared/lib/crypto";
import { prisma } from "../../shared/lib/database";
import type { PortalSession } from "./portal.cookie";
import { portalRepository, type LockoutRow, type PortalInvitationRow } from "./portal.repository";

/**
 * Business rules of the customer portal: docs/features/11-portal-customer.md §5.
 * Guests, RSVPs and the WhatsApp message are served by their own features with the
 * customer actor; this service only lets the customer in.
 */

/** The lockout row that counts the failures of one invitation across all IPs (rule 4). */
export const ALL_IPS = "*";
const DAY_MS = 24 * 60 * 60 * 1000;
/** Tokens are 24 base64url characters (shared/lib/crypto.ts); anything else cannot exist. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,32}$/;

export function isPortalTokenShaped(token: string | undefined): token is string {
  return token !== undefined && TOKEN_PATTERN.test(token);
}

function notFound(): AppError {
  return AppError.notFound(PORTAL_NOT_FOUND_MESSAGE);
}

function toIsoDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

function locked(message: string, lockedUntil: Date): AppError {
  const meta: PortalLoginErrorMeta = { lockedUntil: lockedUntil.toISOString() };
  return new AppError(429, "LOCKED", message, undefined, { ...meta });
}

function invalidPin(remainingAttempts: number): AppError {
  const meta: PortalLoginErrorMeta = { remainingAttempts };
  return new AppError(401, "INVALID_PIN", portalInvalidPinMessage(remainingAttempts), undefined, { ...meta });
}

/** The same length is guaranteed by the schema; timingSafeEqual keeps the comparison constant-time. */
function samePin(given: string, actual: string): boolean {
  const a = Buffer.from(given, "utf8");
  const b = Buffer.from(actual, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The next state of a lockout row after one more wrong PIN (rules 3–4). Failures older
 * than the window, or from before a lock that has run out, are not counted any more.
 */
export function nextFailure(
  row: LockoutRow | undefined,
  ip: string,
  now: Date,
  limits: { windowMs: number; max: number; lockMs: number },
): LockoutRow {
  const stale =
    !row ||
    now.getTime() - row.lastFailedAt.getTime() > limits.windowMs ||
    (row.lockedUntil !== null && row.lockedUntil.getTime() <= now.getTime());
  const failedCount = stale ? 1 : row.failedCount + 1;
  return {
    ip,
    failedCount,
    lastFailedAt: now,
    lockedUntil: failedCount >= limits.max ? new Date(now.getTime() + limits.lockMs) : null,
  };
}

const PER_IP = { windowMs: PORTAL_FAILURE_WINDOW_MS, max: PORTAL_MAX_FAILED_ATTEMPTS, lockMs: PORTAL_LOCK_MS };
const PER_INVITATION = {
  windowMs: PORTAL_ALL_IPS_WINDOW_MS,
  max: PORTAL_MAX_FAILED_ATTEMPTS_ALL_IPS,
  lockMs: PORTAL_ALL_IPS_LOCK_MS,
};

function isLocked(row: LockoutRow | undefined, now: Date): row is LockoutRow & { lockedUntil: Date } {
  return row?.lockedUntil != null && row.lockedUntil.getTime() > now.getTime();
}

export const portalService = {
  /**
   * The invitation behind a portal token, if its portal is open (rule 9): unknown token or
   * the demo → 404, NONAKTIF → 403 PORTAL_CLOSED. A DRAF with a token is a paid online
   * order being prepared (fitur 16 rule 17). Read on EVERY portal request, so
   * deactivating an invitation closes its portal at once.
   */
  async openInvitation(token: string): Promise<PortalInvitationRow> {
    if (!isPortalTokenShaped(token)) throw notFound();
    const row = await portalRepository.findByToken(token);
    if (!row || row.isDemo || !row.portalPinEncrypted) throw notFound();
    if (getPortalAccessLevel(row) === "closed") throw AppError.portalClosed();
    return row;
  },

  /**
   * Rules 2–5. `ip` is the client IP as grouped by the rate limiters (IPv6 per /56).
   * Returns the session to put in the cookie.
   */
  async login(token: string, body: unknown, ip: string, now: Date = new Date()): Promise<PortalSession> {
    const invitation = await this.openInvitation(token);
    const { pin } = portalLoginSchema.parse(body); // 422, not counted as a wrong PIN

    const session = await prisma.$transaction(async (tx) => {
      await portalRepository.lockInvitation(tx, invitation.id);
      const rows = await portalRepository.findLockouts(tx, invitation.id, [ip, ALL_IPS]);
      const own = rows.find((row) => row.ip === ip);
      const all = rows.find((row) => row.ip === ALL_IPS);

      // While locked the PIN is not even looked at, so the lock cannot be used to guess.
      if (isLocked(all, now)) return locked(PORTAL_LOCKED_ALL_IPS_MESSAGE, all.lockedUntil);
      if (isLocked(own, now)) return locked(PORTAL_LOCKED_MESSAGE, own.lockedUntil);

      if (samePin(pin, decryptPin(invitation.portalPinEncrypted!))) {
        await portalRepository.deleteLockout(tx, invitation.id, ip);
        return { invitationId: invitation.id, pinVersion: invitation.portalPinVersion, issuedAt: now.getTime() };
      }

      const nextOwn = nextFailure(own, ip, now, PER_IP);
      const nextAll = nextFailure(all, ALL_IPS, now, PER_INVITATION);
      await portalRepository.saveLockout(tx, invitation.id, nextOwn);
      await portalRepository.saveLockout(tx, invitation.id, nextAll);
      if (nextAll.lockedUntil) return locked(PORTAL_LOCKED_ALL_IPS_MESSAGE, nextAll.lockedUntil);
      if (nextOwn.lockedUntil) return locked(PORTAL_LOCKED_MESSAGE, nextOwn.lockedUntil);
      return invalidPin(PER_IP.max - nextOwn.failedCount);
    });

    // Errors are RETURNED from the transaction so the counted failure is committed.
    if (session instanceof AppError) throw session;
    // Old rows go now and then, without a scheduled job.
    await portalRepository.pruneLockouts(new Date(now.getTime() - DAY_MS), now);
    return session;
  },

  /** Rule 8: the cookie must belong to this invitation and its current PIN. */
  isSessionValid(invitation: PortalInvitationRow, session: PortalSession): boolean {
    return session.invitationId === invitation.id && session.pinVersion === invitation.portalPinVersion;
  },

  info(invitation: PortalInvitationRow): PortalInfo {
    const effectiveStatus = getEffectiveStatus({ status: invitation.status, endsAt: invitation.endsAt });
    return {
      title: invitation.title,
      publicUrl: new URL(`/${invitation.slug ?? ""}`, config.appOrigin).toString(),
      effectiveStatus,
      endsAt: invitation.endsAt?.toISOString() ?? null,
      eventDate: toIsoDay(invitation.eventDate),
      readOnly: getPortalAccessLevel(invitation) === "read",
      preparing: getPortalAccessLevel(invitation) === "prepare",
      previewUrl: invitation.previewToken
        ? new URL(`/preview/${invitation.previewToken}`, config.appOrigin).toString()
        : null,
    };
  },

  /** Admin "Buat PIN Baru" (§4.3, rule 13). Any status, once the portal exists. */
  async regeneratePin(invitationId: string): Promise<PortalPinResult> {
    const row = await portalRepository.findById(invitationId);
    if (!row || row.isDemo) throw AppError.notFound("Undangan tidak ditemukan");
    if (!row.portalToken || !row.portalPinEncrypted) throw AppError.conflict(PORTAL_NOT_ACTIVATED_MESSAGE);
    const pin = generatePin();
    await portalRepository.replacePin(invitationId, encryptPin(pin));
    return { pin };
  },
};
