"use client";

import { MessageSquareText, PencilLine, SquareCheckBig, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export const PORTAL_TABS = [
  { key: "konten", label: "Konten", Icon: PencilLine },
  { key: "tamu", label: "Tamu", Icon: Users },
  { key: "pesan", label: "Pesan WA", Icon: MessageSquareText },
  { key: "kehadiran", label: "Kehadiran", Icon: SquareCheckBig },
] as const satisfies readonly { key: string; label: string; Icon: LucideIcon }[];

export type PortalTabKey = (typeof PORTAL_TABS)[number]["key"];

export function isPortalTab(value: unknown): value is PortalTabKey {
  return PORTAL_TABS.some((tab) => tab.key === value);
}

/** What the portal shows: a tab, or Pengaturan, opened from the ⋯ menu (fitur 15 §8). */
export type PortalPanelKey = PortalTabKey | "pengaturan";

export function isPortalPanel(value: unknown): value is PortalPanelKey {
  return value === "pengaturan" || isPortalTab(value);
}

/** Preparing a paid online order (fitur 16 rule 17): no WhatsApp message or RSVPs yet. */
export const PREPARING_TABS: readonly PortalTabKey[] = ["konten", "tamu"];
export const ALL_TABS: readonly PortalTabKey[] = PORTAL_TABS.map((tab) => tab.key);

interface PortalTabsProps {
  /** The tabs shown, in PORTAL_TABS order. */
  tabs: readonly PortalTabKey[];
  /** Pengaturan selects no tab. */
  active: PortalPanelKey;
  onChange: (tab: PortalTabKey) => void;
  /** Tabs with unsaved changes get the ● marker. */
  dirty: ReadonlySet<PortalPanelKey>;
  variant: "top" | "bottom";
}

/**
 * The portal's tabs: a bar at the bottom of the screen on phones, where the thumb is,
 * and a row under the header from 768 px (docs/features/11-portal-customer.md §8).
 */
export function PortalTabs({ tabs, active, onChange, dirty, variant }: PortalTabsProps) {
  const bottom = variant === "bottom";
  return (
    <div
      role="tablist"
      aria-label="Bagian halaman kelola"
      className={cn(
        bottom
          ? "fixed inset-x-0 bottom-0 z-30 grid border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
          : "hidden gap-1 border-b md:flex",
        bottom && (tabs.length === 2 ? "grid-cols-2" : "grid-cols-4"),
      )}
    >
      {PORTAL_TABS.filter((tab) => tabs.includes(tab.key)).map(({ key, label, Icon }) => {
        const selected = key === active;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            id={`portal-tab-${variant}-${key}`}
            aria-selected={selected}
            aria-controls={`portal-panel-${key}`}
            onClick={() => onChange(key)}
            className={cn(
              "relative outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              bottom
                ? "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium"
                : "-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium",
              selected
                ? bottom
                  ? "text-foreground"
                  : "border-primary text-foreground"
                : bottom
                  ? "text-muted-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {bottom && selected ? <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-primary" /> : null}
            <Icon className={bottom ? "size-6" : "size-4"} strokeWidth={1.8} />
            <span>
              {label}
              {dirty.has(key) ? (
                <span className="ml-1 text-amber-600" title="Ada perubahan yang belum disimpan">
                  ●<span className="sr-only"> (belum disimpan)</span>
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
