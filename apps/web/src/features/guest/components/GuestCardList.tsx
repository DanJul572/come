"use client";

import { WA_MARK_SENT_FAILED_MESSAGE } from "@come/shared";
import { cn } from "@/shared/lib/utils";
import { GuestRowActions } from "./GuestRowActions";
import { GuestRsvpStatus } from "./GuestRsvpStatus";
import { HIGHLIGHT_CLASS, type GuestListProps } from "./GuestTable";
import { SentStatus } from "./SentStatus";

type GuestCardListProps = Omit<GuestListProps, "onToggleAll"> & {
  /** 44 px buttons with Kirim across the card: the customer portal on a phone (fitur 11 C5). */
  large?: boolean;
};

/** Phone list: one card per guest instead of the table (docs/features/08-tamu.md §8). */
export function GuestCardList({ items, readOnly, selected, onToggle, onEdit, onDelete, send, large = false }: GuestCardListProps) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-background">
      {items.map((guest) => (
        <li key={guest.id} className={cn("space-y-3 p-4", send.highlightId === guest.id && HIGHLIGHT_CLASS)}>
          <div className="flex items-start gap-3">
            {readOnly ? null : (
              <input
                type="checkbox"
                className={cn("mt-1 accent-primary", large ? "size-5" : "size-4")}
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
              {send.failedIds.has(guest.id) ? (
                <p role="alert" className="text-xs text-destructive">
                  {WA_MARK_SENT_FAILED_MESSAGE}
                </p>
              ) : null}
            </div>
          </div>
          <div className={cn("flex items-start gap-2", large ? "[&>a]:flex-1 [&>button:first-child]:flex-1" : "flex-wrap")}>
            <GuestRowActions
              guest={guest}
              readOnly={readOnly}
              send={send}
              onEdit={onEdit}
              onDelete={onDelete}
              large={large}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
