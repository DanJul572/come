"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { isApiError } from "@/shared/lib/http";
import { Button } from "@/shared/ui/button";
import { buildLoginUrl } from "../lib/redirect";
import { useMe } from "../queries/useMe";

/**
 * Shows its children only to a logged-in admin. This is a UX guard, NOT the security
 * boundary: the real check is requireAdmin on every API endpoint. Hiding a page in the
 * browser protects nothing by itself, but it avoids showing empty admin screens.
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const me = useMe();
  const isLoggedOut = isApiError(me.error, 401);

  useEffect(() => {
    if (isLoggedOut) router.replace(buildLoginUrl(search ? `${pathname}?${search}` : pathname));
  }, [isLoggedOut, pathname, search, router]);

  if (me.isSuccess) return children;

  if (me.isError && !isLoggedOut) {
    return (
      <FullScreen>
        <p className="text-sm text-muted-foreground">{me.error.message}</p>
        <Button variant="outline" onClick={() => void me.refetch()}>
          Coba lagi
        </Button>
      </FullScreen>
    );
  }

  return (
    <FullScreen>
      <p className="text-sm text-muted-foreground">Memuat…</p>
    </FullScreen>
  );
}

function FullScreen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-4">{children}</div>;
}
