"use client";

import type { RsvpItem } from "@come/shared";
import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { AttendanceBadge } from "./AttendanceBadge";

export interface RsvpListProps {
  items: RsvpItem[];
  /** Admin only (docs/features/09-rsvp.md rule 12). */
  canDelete: boolean;
  onDelete: (rsvp: RsvpItem) => void;
}

/**
 * List from 1024 px (docs/features/09-rsvp.md rule 17). "Tidak terdaftar" sits under the
 * name and the number of people in the badge, so the table fits next to the admin sidebar.
 */
export function RsvpTable({ items, canDelete, onDelete }: RsvpListProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama</TableHead>
          <TableHead>Nomor WA</TableHead>
          <TableHead>Kehadiran · orang</TableHead>
          <TableHead>Waktu respons</TableHead>
          {canDelete ? <TableHead className="text-right">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((rsvp) => (
          <TableRow key={rsvp.id}>
            <TableCell className="min-w-40">
              <p className="font-medium break-words">{rsvp.name}</p>
              {rsvp.registered ? null : <p className="text-xs text-muted-foreground">Tidak terdaftar</p>}
            </TableCell>
            <TableCell className="whitespace-nowrap tabular-nums">{rsvp.phoneDisplay ?? "—"}</TableCell>
            <TableCell>
              <AttendanceBadge attendance={rsvp.attendance} pax={rsvp.pax} />
            </TableCell>
            <TableCell className="text-muted-foreground">{formatDateTime(rsvp.respondedAt)}</TableCell>
            {canDelete ? (
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  className="h-8 px-3 text-destructive"
                  onClick={() => onDelete(rsvp)}
                  aria-label={`Hapus RSVP ${rsvp.name}`}
                >
                  Hapus
                </Button>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
