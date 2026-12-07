import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { authRepository } from "./auth.repository";
import {
  createAdminSchema,
  type ChangePasswordInput,
  type CreateAdminInput,
  type LoginInput,
} from "./auth.schema";
import type { AdminProfile } from "./auth.types";

/** One message for every login failure, so attackers cannot tell which emails exist. */
const INVALID_CREDENTIALS_MESSAGE = "Email atau password salah";

/**
 * Hash of a random string, created on first use. When the email is unknown we still
 * run bcrypt.compare against this hash, so "unknown email" takes as long as "wrong
 * password" and response time does not reveal which emails are registered.
 */
let dummyHashPromise: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= bcrypt.hash(randomUUID(), config.BCRYPT_COST);
  return dummyHashPromise;
}

/** The only shape of an admin that leaves this service: the password hash never does. */
function toProfile(admin: { id: string; name: string; email: string }): AdminProfile {
  return { id: admin.id, name: admin.name, email: admin.email };
}

export const authService = {
  async login(input: LoginInput): Promise<AdminProfile> {
    const admin = await authRepository.findByEmail(input.email);
    const passwordMatches = await bcrypt.compare(
      input.password,
      admin?.passwordHash ?? (await getDummyHash()),
    );

    // The inactive check comes AFTER bcrypt on purpose: same timing and same message
    // for every failure (unknown email, wrong password, deactivated account).
    if (!admin || !passwordMatches || !admin.isActive) {
      throw AppError.unauthenticated(INVALID_CREDENTIALS_MESSAGE);
    }

    await authRepository.updateLastLoginAt(admin.id, new Date());
    return toProfile(admin);
  },

  /** Returns the admin only if the account still exists AND is active. */
  async getActiveAdmin(id: string): Promise<AdminProfile | null> {
    const admin = await authRepository.findById(id);
    return admin?.isActive ? toProfile(admin) : null;
  },

  async changePassword(adminId: string, input: ChangePasswordInput, currentSessionId: string): Promise<void> {
    const admin = await authRepository.findById(adminId);
    if (!admin?.isActive) throw AppError.unauthenticated();

    const currentPasswordMatches = await bcrypt.compare(input.currentPassword, admin.passwordHash);
    if (!currentPasswordMatches) {
      throw AppError.invalidField("currentPassword", "Password lama salah");
    }

    const newHash = await bcrypt.hash(input.newPassword, config.BCRYPT_COST);
    await authRepository.updatePasswordAndRevokeOtherSessions(admin.id, newHash, currentSessionId);
  },

  /** Developer CLI only (pnpm admin:create). There is no HTTP endpoint for this on purpose. */
  async createAdmin(rawInput: CreateAdminInput): Promise<AdminProfile> {
    const input = createAdminSchema.parse(rawInput);
    if (await authRepository.findByEmail(input.email)) {
      throw AppError.conflict(`Email ${input.email} sudah terdaftar`);
    }
    const passwordHash = await bcrypt.hash(input.password, config.BCRYPT_COST);
    const admin = await authRepository.create({ name: input.name, email: input.email, passwordHash });
    return toProfile(admin);
  },

  /** Developer CLI only (pnpm admin:deactivate). Also logs the admin out of every device. */
  async deactivateAdmin(email: string): Promise<AdminProfile> {
    const admin = await authRepository.findByEmail(email.trim().toLowerCase());
    if (!admin) throw AppError.notFound(`Admin dengan email ${email} tidak ditemukan`);
    await authRepository.setActive(admin.id, false);
    await authRepository.deleteAllSessions(admin.id);
    return toProfile(admin);
  },
};
