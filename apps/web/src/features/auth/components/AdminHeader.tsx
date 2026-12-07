"use client";

import Link from "next/link";
import { useMe } from "../queries/useMe";
import { LogoutButton } from "./LogoutButton";

/**
 * Minimal admin header: app name, logged-in admin, Akun and Keluar.
 * Fitur 13 (dashboard) will replace it with the full sidebar layout.
 */
export function AdminHeader() {
  const { data: admin } = useMe();

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/admin" className="font-semibold">
          Come Admin
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <span className="hidden text-muted-foreground sm:inline">{admin?.name}</span>
          <Link href="/admin/akun" className="rounded-md px-3 py-2 hover:bg-muted">
            Akun
          </Link>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
