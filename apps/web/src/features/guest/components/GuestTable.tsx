"use client";

import type { GuestItem } from "@come/shared";
import { Button } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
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
}

const checkboxClass = "size-4 accent-primary";

/** Desktop list (docs/features/08-tamu.md §8). Kirim WA comes with fitur 10. */
export function GuestTable({ items, readOnly, selected, onToggle, onToggleAll, onEdit, onDelete }: GuestListProps) {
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
          <TableRow key={guest.id} data-state={selected.has(guest.id) ? "selected" : undefined}>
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
                <GuestRsvpStatus rsvp={guest.rsvp} />
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-start justify-end gap-2">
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
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
