"use client";

import { useRouter } from "next/navigation";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";
import { LOGIN_PATH } from "../lib/redirect";
import { useLogout } from "../queries/useLogout";
import { useMe } from "../queries/useMe";

const ACCOUNT_PATH = "/admin/akun";

/**
 * Account menu in the admin header (docs/features/13-dashboard-admin.md §6): the
 * trigger shows the admin's initial and name (name hidden on phones), the menu
 * opens the Akun page or logs out.
 */
export function AccountMenu() {
  const router = useRouter();
  const { data: admin } = useMe();
  const logout = useLogout();
  const name = admin?.name ?? "";

  return (
    <DropdownMenu
      label={name ? `Menu akun ${name}` : "Menu akun"}
      triggerVariant="ghost"
      triggerClassName="h-9 gap-2 px-1.5 sm:pr-2.5"
      trigger={
        <>
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
          >
            {name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <span className="hidden max-w-40 truncate text-sm font-normal text-muted-foreground sm:inline">{name}</span>
          <ChevronIcon />
        </>
      }
      items={[
        { label: "Akun", onSelect: () => router.push(ACCOUNT_PATH) },
        {
          label: "Keluar",
          destructive: true,
          disabled: logout.isPending,
          // Go to the login page even if the request fails (e.g. offline): from the
          // admin's point of view they asked to leave, so the screen must not stay open.
          onSelect: () => logout.mutate(undefined, { onSettled: () => router.replace(LOGIN_PATH) }),
        },
      ]}
    />
  );
}

function ChevronIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className="hidden text-muted-foreground sm:block"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
