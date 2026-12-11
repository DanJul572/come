import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

const portalInvitationSelect = {
  id: true,
  isDemo: true,
  slug: true,
  title: true,
  eventDate: true,
  status: true,
  endsAt: true,
  portalToken: true,
  portalPinEncrypted: true,
  portalPinVersion: true,
  previewToken: true,
  source: true,
} satisfies Prisma.InvitationSelect;

export type PortalInvitationRow = Prisma.InvitationGetPayload<{ select: typeof portalInvitationSelect }>;

export interface LockoutRow {
  ip: string;
  failedCount: number;
  lastFailedAt: Date;
  lockedUntil: Date | null;
}

type Db = Prisma.TransactionClient | typeof prisma;

/** Database access of the customer portal only. */
export const portalRepository = {
  findByToken(token: string) {
    return prisma.invitation.findUnique({ where: { portalToken: token }, select: portalInvitationSelect });
  },

  findById(id: string) {
    return prisma.invitation.findUnique({ where: { id }, select: portalInvitationSelect });
  },

  /**
   * Serializes the logins of one invitation until the transaction ends, so parallel wrong
   * PINs cannot all pass the lock check before any of them is counted (rule 3).
   */
  async lockInvitation(tx: Prisma.TransactionClient, invitationId: string): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`portal-login:${invitationId}`}, 0))`;
  },

  findLockouts(tx: Db, invitationId: string, ips: string[]): Promise<LockoutRow[]> {
    return tx.portalLockout.findMany({
      where: { invitationId, ip: { in: ips } },
      select: { ip: true, failedCount: true, lastFailedAt: true, lockedUntil: true },
    });
  },

  saveLockout(tx: Db, invitationId: string, row: LockoutRow) {
    const data = { failedCount: row.failedCount, lastFailedAt: row.lastFailedAt, lockedUntil: row.lockedUntil };
    return tx.portalLockout.upsert({
      where: { invitationId_ip: { invitationId, ip: row.ip } },
      create: { invitationId, ip: row.ip, ...data },
      update: data,
    });
  },

  deleteLockout(tx: Db, invitationId: string, ip: string) {
    return tx.portalLockout.deleteMany({ where: { invitationId, ip } });
  },

  /** Rows without a failure since `before` and without a running lock. */
  pruneLockouts(before: Date, now: Date) {
    return prisma.portalLockout.deleteMany({
      where: { lastFailedAt: { lt: before }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
    });
  },

  /**
   * New PIN (rule 13): pin version + 1 ends every portal cookie, and the lockouts go. Raw
   * SQL so updated_at, the version of the admin's content form, stays as it is.
   */
  async replacePin(invitationId: string, encryptedPin: string): Promise<void> {
    await prisma.$transaction([
      prisma.$executeRaw`UPDATE invitations SET portal_pin_encrypted = ${encryptedPin}, portal_pin_version = portal_pin_version + 1 WHERE id = ${invitationId}::uuid`,
      prisma.portalLockout.deleteMany({ where: { invitationId } }),
    ]);
  },
};
