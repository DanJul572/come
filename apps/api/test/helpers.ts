import { authService } from "../src/features/auth";
import { prisma } from "../src/shared/lib/database";

/** Empties every table touched by the tests. Call in beforeEach so tests never depend on each other. */
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe("TRUNCATE TABLE admins, sessions, category_settings, templates, invitations, media, music, guests, rsvps, wishes, portal_lockouts, payments, orders RESTART IDENTITY CASCADE");
}

export const TEST_ADMIN = {
  name: "Admin Test",
  email: "admin@example.com",
  password: "password-awal-123",
};

export function createTestAdmin(overrides: Partial<typeof TEST_ADMIN> = {}) {
  return authService.createAdmin({ ...TEST_ADMIN, ...overrides });
}

/** The browser always sends this Origin for requests from our frontend. */
export const FRONTEND_ORIGIN = "http://localhost:3000";
