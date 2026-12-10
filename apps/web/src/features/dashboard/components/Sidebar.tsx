"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/utils";
import { ADMIN_NAV, isNavItemActive } from "../lib/nav";

interface SidebarProps {
  /** Called when a menu item is clicked (the mobile drawer closes itself with it). */
  onNavigate?: () => void;
}

/** App name + menu. Used in the desktop sidebar and inside the mobile drawer. */
export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/admin" className="font-semibold" onClick={onNavigate}>
          Come Admin
        </Link>
      </div>
      <nav aria-label="Menu admin" className="flex-1 space-y-1 p-3">
        {ADMIN_NAV.map((item) => {
          const active = isNavItemActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
