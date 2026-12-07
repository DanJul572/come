"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { getSafeNextPath } from "../lib/redirect";
import { useMe } from "../queries/useMe";
import { LoginForm } from "./LoginForm";

/** /admin/login: shows the form, or sends an already logged-in admin straight on. */
export function LoginScreen() {
  const router = useRouter();
  const nextPath = getSafeNextPath(useSearchParams().get("next"));
  const me = useMe();

  useEffect(() => {
    if (me.isSuccess) router.replace(nextPath);
  }, [me.isSuccess, nextPath, router]);

  // replace (not push): the Back button must not return to the login page.
  const goNext = () => router.replace(nextPath);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Masuk Admin</CardTitle>
          <CardDescription>Gunakan email dan password akun admin Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          {me.isPending || me.isSuccess ? (
            <p className="text-sm text-muted-foreground">Memuat…</p>
          ) : (
            <LoginForm onSuccess={goNext} />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
