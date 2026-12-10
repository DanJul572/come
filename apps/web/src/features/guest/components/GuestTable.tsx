"use client";

import { WA_MARK_SENT_FAILED_MESSAGE, type GuestItem } from "@come/shared";
import { cn } from "@/shared/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { GuestRowActions, type GuestSendProps } from "./GuestRowActions";
import { GuestRsvpStatus } from "./GuestRsvpStatus";
import { SentStatus } from "./SentStatus";

export interface GuestListProps {
  items: GuestItem[];
  readOnly: boolean;
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  onEdit: (guest: GuestItem) => void;
  onDelete: (guest: GuestItem) => void;
  send: GuestSendProps;
}

const checkboxClass = "size-4 accent-primary";
/** The next guest to send to (docs/features/10-whatsapp.md rule 20). */
export const HIGHLIGHT_CLASS = "bg-green-50 ring-2 ring-green-600 ring-inset";

/** Desktop list (docs/features/08-tamu.md §8). */
export function GuestTable({ items, readOnly, selected, onToggle, onToggleAll, onEdit, onDelete, send }: GuestListProps) {
  const allChecked = items.length > 0 && items.every((guest) => selected.has(guest.id));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {readOnly ? null : (
            <TableHead className="w-10">
              <input
                type="checkbox"
                className={checkboxClass}
                aria-label="Pilih semua tamu di halaman ini"
                checked={allChecked}
                onChange={(event) => onToggleAll(event.target.checked)}
              />
            </TableHead>
          )}
          <TableHead>Nama</TableHead>
          <TableHead>Nomor WA</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((guest) => (
          <TableRow
            key={guest.id}
            data-state={selected.has(guest.id) ? "selected" : undefined}
            className={cn(send.highlightId === guest.id && HIGHLIGHT_CLASS)}
          >
            {readOnly ? null : (
              <TableCell>
                <input
                  type="checkbox"
                  className={checkboxClass}
                  aria-label={`Pilih ${guest.name}`}
                  checked={selected.has(guest.id)}
                  onChange={() => onToggle(guest.id)}
                />
              </TableCell>
            )}
            <TableCell className="min-w-40 font-medium">{guest.name}</TableCell>
            <TableCell className="whitespace-nowrap tabular-nums">{guest.phoneDisplay}</TableCell>
            <TableCell>
              {/* One column for both, so the table still fits at 1024 px next to the sidebar. */}
              <div className="flex flex-col items-start gap-1.5">
                <SentStatus sentAt={guest.sentAt} />
                {send.failedIds.has(guest.id) ? (
                  <p role="alert" className="max-w-48 text-xs text-destructive">
                    {WA_MARK_SENT_FAILED_MESSAGE}
                  </p>
                ) : null}
                <GuestRsvpStatus rsvp={guest.rsvp} />
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-start justify-end gap-2">
                <GuestRowActions guest={guest} readOnly={readOnly} send={send} onEdit={onEdit} onDelete={onDelete} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
