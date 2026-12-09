"use client";

import { Button } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { GuestRsvpStatus } from "./GuestRsvpStatus";
import type { GuestListProps } from "./GuestTable";
import { SentStatus } from "./SentStatus";

/** Phone list: one card per guest instead of the table (docs/features/08-tamu.md §8). */
export function GuestCardList({ items, readOnly, selected, onToggle, onEdit, onDelete }: Omit<GuestListProps, "onToggleAll">) {
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((guest) => (
        <li key={guest.id} className="space-y-3 p-4">
          <div className="flex items-start gap-3">
            {readOnly ? null : (
              <input
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                aria-label={`Pilih ${guest.name}`}
                checked={selected.has(guest.id)}
                onChange={() => onToggle(guest.id)}
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium break-words">{guest.name}</p>
              <p className="text-sm text-muted-foreground tabular-nums">{guest.phoneDisplay}</p>
              <div className="flex flex-wrap items-start gap-2">
                <SentStatus sentAt={guest.sentAt} />
                <GuestRsvpStatus rsvp={guest.rsvp} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={guest.link} label="Salin Link" className="h-8 px-3" />
            {readOnly ? null : (
              <>
                <Button variant="outline" className="h-8 px-3" onClick={() => onEdit(guest)} aria-label={`Ubah ${guest.name}`}>
                  Ubah
                </Button>
                <Button
                  variant="outline"
                  className="h-8 px-3 text-destructive"
                  onClick={() => onDelete(guest)}
                  aria-label={`Hapus ${guest.name}`}
                >
                  Hapus
                </Button>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
