"use client";

import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { AttendanceBadge } from "./AttendanceBadge";
import type { RsvpListProps } from "./RsvpTable";

/** Below 1024 px: one card per RSVP instead of the table (docs/features/09-rsvp.md rule 17). */
export function RsvpCardList({ items, canDelete, onDelete }: RsvpListProps) {
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((rsvp) => (
        <li key={rsvp.id} className="flex items-start gap-3 p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium break-words">{rsvp.name}</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {rsvp.phoneDisplay ?? "Tidak terdaftar"}
            </p>
            <AttendanceBadge attendance={rsvp.attendance} pax={rsvp.pax} />
            <p className="text-xs text-muted-foreground">{formatDateTime(rsvp.respondedAt)}</p>
          </div>
          {canDelete ? (
            <Button
              variant="outline"
              className="h-8 px-3 text-destructive"
              onClick={() => onDelete(rsvp)}
              aria-label={`Hapus RSVP ${rsvp.name}`}
            >
              Hapus
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
