import { emailField, newPasswordField } from "@come/shared";
import { z } from "zod";

// Request schemas used by the HTTP endpoints live in @come/shared, because the web
// app validates the same forms. They are re-exported so this feature has one import point.
export { changePasswordSchema, loginSchema } from "@come/shared";
export type { ChangePasswordInput, LoginInput } from "@come/shared";

/** Used only by the developer CLI (scripts/admin-create.ts), so it stays in the API. */
export const createAdminSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Nama wajib diisi" })
    .max(100, { error: "Nama maksimal 100 karakter" }),
  email: emailField,
  password: newPasswordField,
});
export type CreateAdminInput = z.infer<typeof createAdminSchema>;
