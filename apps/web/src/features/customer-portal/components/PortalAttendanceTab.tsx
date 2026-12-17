"use client";

import { useState } from "react";
import { RsvpManager } from "@/features/rsvp";
import { WishManager } from "@/features/wish";
import { cn } from "@/shared/lib/utils";

type AttendanceView = "konfirmasi" | "ucapan";

const VIEWS: { key: AttendanceView; label: string }[] = [
  { key: "konfirmasi", label: "Konfirmasi" },
  { key: "ucapan", label: "Ucapan" },
];

/** `?view=` of the address: `ucapan` or, by default, the RSVPs. */
export function readAttendanceView(search: string): AttendanceView {
  return new URLSearchParams(search).get("view") === "ucapan" ? "ucapan" : "konfirmasi";
}

interface PortalAttendanceTabProps {
  scope: { kind: "portal"; token: string };
  readOnly: boolean;
}

/**
 * The portal's Kehadiran tab (docs/features/17-ucapan.md §8): Konfirmasi | Ucapan above the
 * content, full width on phones. The choice sits in the address (`?tab=kehadiran&view=ucapan`)
 * so a reload stays there, while the bottom tab bar keeps its 4 tabs.
 */
export function PortalAttendanceTab({ scope, readOnly }: PortalAttendanceTabProps) {
  const [view, setView] = useState<AttendanceView>(() => readAttendanceView(window.location.search));

  function choose(next: AttendanceView) {
    setView(next);
    const url = new URL(window.location.href);
    if (next === "ucapan") url.searchParams.set("view", next);
    else url.searchParams.delete("view");
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Tampilkan" className="grid grid-cols-2 rounded-lg border bg-muted p-1 sm:inline-grid sm:w-72">
        {VIEWS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={view === item.key}
            onClick={() => choose(item.key)}
            className={cn(
              "h-10 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              view === item.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {view === "konfirmasi" ? <RsvpManager scope={scope} canDelete={false} /> : <WishManager scope={scope} readOnly={readOnly} />}
    </div>
  );
}
