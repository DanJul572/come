"use client";

import { toWibDate, type PortalInfo } from "@come/shared";
import { Eye, ExternalLink, LogOut, Rocket, Settings } from "lucide-react";
import { formatDay } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";
import { StatusBadge } from "@/shared/ui/status-badge";

interface PortalHeaderProps {
  info: PortalInfo;
  onOpenSettings: () => void;
  /** Pengaturan has unsaved changes: the menu item gets the ● marker. */
  settingsDirty: boolean;
  onLogout: () => void;
  /** Preparing a paid online order: "Terbitkan" (fitur 16 rule 18). */
  onPublish: () => void;
}

/**
 * One compact line on a phone: title, status and a ⋯ menu with "Pengaturan" (fitur 15),
 * "Lihat Undangan" and "Keluar"; the end date below it (docs/features/11-portal-customer.md §8).
 */
export function PortalHeader({ info, onOpenSettings, settingsDirty, onLogout, onPublish }: PortalHeaderProps) {
  // Not public yet while preparing: Pratinjau instead of Lihat Undangan.
  const viewUrl = info.preparing ? info.previewUrl : info.publicUrl;
  const viewLabel = info.preparing ? "Pratinjau" : "Lihat Undangan";
  const ViewIcon = info.preparing ? Eye : ExternalLink;
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-base font-semibold sm:text-lg">{info.title || "Undangan"}</h1>
          <StatusBadge status={info.effectiveStatus} className="shrink-0" />
        </div>
        {info.preparing ? (
          <p className="truncate text-xs text-muted-foreground sm:text-sm">Belum terbit</p>
        ) : info.endsAt ? (
          <p className="truncate text-xs text-muted-foreground sm:text-sm">
            {info.effectiveStatus === "BERAKHIR" ? "Berakhir" : "Aktif sampai"} {formatDay(toWibDate(info.endsAt))}
          </p>
        ) : null}
      </div>
      {viewUrl ? (
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted sm:inline-flex"
        >
          <ViewIcon className="size-4" />
          {viewLabel}
        </a>
      ) : null}
      {/* In the sticky header, so publishing is always one tap away; the bottom belongs to Simpan. */}
      {info.preparing ? (
        <Button onClick={onPublish} className="h-11 px-3 sm:h-9 sm:px-4">
          <Rocket className="size-4" />
          Terbitkan
        </Button>
      ) : null}
      <DropdownMenu
        label="Menu halaman kelola"
        triggerClassName="size-11 sm:size-9"
        items={[
          { label: settingsDirty ? "Pengaturan ●" : "Pengaturan", icon: Settings, onSelect: onOpenSettings },
          ...(viewUrl
            ? [{ label: viewLabel, icon: ViewIcon, onSelect: () => window.open(viewUrl, "_blank", "noopener,noreferrer") }]
            : []),
          { label: "Keluar", icon: LogOut, onSelect: onLogout },
        ]}
      />
    </div>
  );
}
