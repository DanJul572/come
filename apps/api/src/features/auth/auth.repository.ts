import { prisma } from "../../shared/lib/database";

/**
 * Database access for the auth feature. Only queries live here, no business rules,
 * so the service can be read without Prisma details and queries can be changed
 * without touching the rules.
 */
export const authRepository = {
  findByEmail(email: string) {
    return prisma.admin.findUnique({ where: { email } });
  },

  findById(id: string) {
    return prisma.admin.findUnique({ where: { id } });
  },

  create(data: { name: string; email: string; passwordHash: string }) {
    return prisma.admin.create({ data });
  },

  updateLastLoginAt(id: string, at: Date) {
    return prisma.admin.update({ where: { id }, data: { lastLoginAt: at } });
  },

  setActive(id: string, isActive: boolean) {
    return prisma.admin.update({ where: { id }, data: { isActive } });
  },

  /**
   * Changes the password and logs out the admin's OTHER sessions in one transaction:
   * either both happen or neither does.
   */
  updatePasswordAndRevokeOtherSessions(id: string, passwordHash: string, keepSessionId: string) {
    return prisma.$transaction([
      prisma.admin.update({ where: { id }, data: { passwordHash } }),
      prisma.$executeRaw`DELETE FROM sessions WHERE sess->>'adminId' = ${id} AND sid <> ${keepSessionId}`,
    ]);
  },

  /** Logs the admin out everywhere (used when the account is deactivated). */
  deleteAllSessions(id: string) {
    return prisma.$executeRaw`DELETE FROM sessions WHERE sess->>'adminId' = ${id}`;
  },
};
