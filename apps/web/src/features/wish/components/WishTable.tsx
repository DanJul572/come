"use client";

import type { WishItem } from "@come/shared";
import { formatDateTime } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { WishText } from "@/templates/_core/components/WishText";

export interface WishListProps {
  items: WishItem[];
  /** false = only look (portal while BERAKHIR, rule 24). */
  canManage: boolean;
  /** The wish whose hide/show is being saved: its button waits. */
  pendingId: string | null;
  onToggleHidden: (wish: WishItem) => void;
  onDelete: (wish: WishItem) => void;
}

/** "Tidak terdaftar" under the name, "Tersembunyi" next to it (rule 28). */
export function WishSender({ wish }: { wish: WishItem }) {
  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium break-words [overflow-wrap:anywhere]">{wish.name}</span>
        {wish.isHidden ? <Badge variant="secondary">Tersembunyi</Badge> : null}
      </p>
      {wish.registered ? null : <p className="text-xs text-muted-foreground">Tidak terdaftar</p>}
    </div>
  );
}

const TEXT_CLASS = "text-sm text-foreground";
const MORE_CLASS = "mt-1 text-xs font-medium text-primary underline underline-offset-2";

/**
 * Lists from 1024 px (rule 28). The time sits under the name so the text keeps most of the
 * width next to the admin sidebar; the text is cut at 3 lines with "Selengkapnya".
 */
export function WishTable({ items, canManage, pendingId, onToggleHidden, onDelete }: WishListProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-44">Nama · waktu</TableHead>
          <TableHead>Ucapan</TableHead>
          {canManage ? <TableHead className="w-32 text-right xl:w-52">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((wish) => (
          <TableRow key={wish.id} className={wish.isHidden ? "bg-muted/40" : undefined}>
            <TableCell className="align-top">
              <WishSender wish={wish} />
              <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(wish.sentAt)}</p>
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              <WishText text={wish.message} lines={3} className={TEXT_CLASS} buttonClassName={MORE_CLASS} />
            </TableCell>
            {canManage ? (
              <TableCell className="align-top text-right whitespace-nowrap">
                {/* Stacked next to the admin sidebar, side by side once there is room. */}
                <div className="flex flex-col items-end gap-2 xl:flex-row xl:justify-end">
                  <Button
                    variant="outline"
                    className="h-8 px-3"
                    disabled={pendingId === wish.id}
                    onClick={() => onToggleHidden(wish)}
                    aria-label={`${wish.isHidden ? "Tampilkan" : "Sembunyikan"} ucapan ${wish.name}`}
                  >
                    {wish.isHidden ? "Tampilkan" : "Sembunyikan"}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-8 px-3 text-destructive"
                    onClick={() => onDelete(wish)}
                    aria-label={`Hapus ucapan ${wish.name}`}
                  >
                    Hapus
                  </Button>
                </div>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
