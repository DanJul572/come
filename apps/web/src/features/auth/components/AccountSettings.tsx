"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useMe } from "../queries/useMe";
import { ChangePasswordForm } from "./ChangePasswordForm";

/** /admin/akun: profile is read-only (only developers manage accounts), password can be changed. */
export function AccountSettings() {
  const { data: admin } = useMe();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Akun</h1>

      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>Nama dan email hanya bisa diubah oleh developer.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted-foreground">Nama</dt>
            <dd>{admin?.name}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{admin?.email}</dd>
          </dl>
        </CardContent>
      </Card>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Ganti Password</CardTitle>
          <CardDescription>Minimal 8 karakter.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
