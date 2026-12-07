import { changePasswordFields, newPasswordMustDiffer } from "@come/shared";
import { z } from "zod";

/**
 * Same rules as the API + a confirmation field that only exists in the UI
 * (the API never receives confirmNewPassword).
 */
export const changePasswordFormSchema = z
  .object({
    ...changePasswordFields,
    confirmNewPassword: z.string().min(1, { error: "Ulangi password baru" }),
  })
  .refine(newPasswordMustDiffer.check, newPasswordMustDiffer.params)
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    path: ["confirmNewPassword"],
    error: "Konfirmasi password tidak sama",
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
