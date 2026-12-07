"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { useChangePassword } from "../queries/useChangePassword";
import { changePasswordFormSchema } from "../schemas/change-password.schema";

const EMPTY_VALUES = { currentPassword: "", newPassword: "", confirmNewPassword: "" };

export function ChangePasswordForm() {
  const changePassword = useChangePassword();
  const [succeeded, setSucceeded] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(changePasswordFormSchema), defaultValues: EMPTY_VALUES });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setSucceeded(false);
    try {
      // confirmNewPassword is deliberately NOT sent: it is a UI-only check.
      await changePassword.mutateAsync({ currentPassword, newPassword });
      reset(EMPTY_VALUES); // never leave passwords sitting in the form
      setSucceeded(true);
    } catch (error) {
      applyApiError(error, setError, ["currentPassword", "newPassword"]);
    }
  });

  const field = (name: keyof typeof EMPTY_VALUES) => ({
    id: name,
    type: "password",
    "aria-invalid": !!errors[name],
    "aria-describedby": `${name}-error`,
    ...register(name),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {succeeded ? (
        <Alert variant="success">Password berhasil diubah. Sesi di perangkat lain sudah dikeluarkan.</Alert>
      ) : null}
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

      <FormField id="currentPassword" label="Password lama" error={errors.currentPassword?.message}>
        <Input autoComplete="current-password" {...field("currentPassword")} />
      </FormField>
      <FormField id="newPassword" label="Password baru" error={errors.newPassword?.message}>
        <Input autoComplete="new-password" {...field("newPassword")} />
      </FormField>
      <FormField id="confirmNewPassword" label="Ulangi password baru" error={errors.confirmNewPassword?.message}>
        <Input autoComplete="new-password" {...field("confirmNewPassword")} />
      </FormField>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Menyimpan…" : "Simpan Password"}
      </Button>
    </form>
  );
}
