import { z } from "zod";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "../constants/auth";

const utf8ByteLength = (value: string) => new TextEncoder().encode(value).length;

/**
 * Emails are compared case-insensitively, so they are always trimmed and lower-cased
 * BEFORE the format check (otherwise " Admin@Mail.com " would fail validation).
 */
export const emailField = z
  .string({ error: "Email wajib diisi" })
  .trim()
  .toLowerCase()
  .min(1, { error: "Email wajib diisi" })
  .max(150, { error: "Email maksimal 150 karakter" })
  .pipe(z.email({ error: "Format email tidak valid" }));

/** Rules for a password that is being SET (new password). */
export const newPasswordField = z
  .string({ error: "Password wajib diisi" })
  .min(PASSWORD_MIN_LENGTH, { error: `Password minimal ${PASSWORD_MIN_LENGTH} karakter` })
  .refine((value) => utf8ByteLength(value) <= PASSWORD_MAX_BYTES, {
    error: "Password terlalu panjang",
  });

/**
 * A password that is being CHECKED only needs to be non-empty. The upper bound keeps
 * an attacker from making the server hash megabytes of input.
 */
const existingPasswordField = z
  .string({ error: "Password wajib diisi" })
  .min(1, { error: "Password wajib diisi" })
  .max(200, { error: "Password terlalu panjang" });

export const loginSchema = z.object({
  email: emailField,
  password: existingPasswordField,
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Field rules for changing a password. Exported so the web form can add a confirmation field. */
export const changePasswordFields = {
  currentPassword: existingPasswordField,
  newPassword: newPasswordField,
};

/** Shared refinement: reusing the old password is not a real change. */
export const newPasswordMustDiffer = {
  check: (value: { currentPassword: string; newPassword: string }) =>
    value.currentPassword !== value.newPassword,
  params: { path: ["newPassword"], error: "Password baru harus berbeda dari password lama" },
};

export const changePasswordSchema = z
  .object(changePasswordFields)
  .refine(newPasswordMustDiffer.check, newPasswordMustDiffer.params);
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
