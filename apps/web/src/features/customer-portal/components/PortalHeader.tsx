"use client";

import { toWibDate, type PortalInfo } from "@come/shared";
import { ExternalLink, LogOut, Settings } from "lucide-react";
import { formatDay } from "@/shared/lib/format";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";
import { StatusBadge } from "@/shared/ui/status-badge";

interface PortalHeaderProps {
  info: PortalInfo;
  onOpenSettings: () => void;
  /** Pengaturan has unsaved changes: the menu item gets the ● marker. */
  settingsDirty: boolean;
  onLogout: () => void;
}

/**
 * One compact line on a phone: title, status and a ⋯ menu with "Pengaturan" (fitur 15),
 * "Lihat Undangan" and "Keluar"; the end date below it (docs/features/11-portal-customer.md §8).
 */
export function PortalHeader({ info, onOpenSettings, settingsDirty, onLogout }: PortalHeaderProps) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-base font-semibold sm:text-lg">{info.title || "Undangan"}</h1>
          <StatusBadge status={info.effectiveStatus} className="shrink-0" />
        </div>
        {info.endsAt ? (
          <p className="truncate text-xs text-muted-foreground sm:text-sm">
            {info.effectiveStatus === "BERAKHIR" ? "Berakhir" : "Aktif sampai"} {formatDay(toWibDate(info.endsAt))}
          </p>
        ) : null}
      </div>
      <a
        href={info.publicUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted sm:inline-flex"
      >
        <ExternalLink className="size-4" />
        Lihat Undangan
      </a>
      <DropdownMenu
        label="Menu halaman kelola"
        triggerClassName="size-11 sm:size-9"
        items={[
          { label: settingsDirty ? "Pengaturan ●" : "Pengaturan", icon: Settings, onSelect: onOpenSettings },
          {
            label: "Lihat Undangan",
            icon: ExternalLink,
            onSelect: () => window.open(info.publicUrl, "_blank", "noopener,noreferrer"),
          },
          { label: "Keluar", icon: LogOut, onSelect: onLogout },
        ]}
      />
    </div>
  );
}
