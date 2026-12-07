"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { LOGIN_PATH } from "../lib/redirect";
import { useLogout } from "../queries/useLogout";

export function LogoutButton() {
  const router = useRouter();
  const logout = useLogout();

  return (
    <Button
      variant="ghost"
      disabled={logout.isPending}
      // Go to the login page even if the request fails (e.g. offline): from the
      // admin's point of view they asked to leave, so the screen must not stay open.
      onClick={() => logout.mutate(undefined, { onSettled: () => router.replace(LOGIN_PATH) })}
    >
      Keluar
    </Button>
  );
}
