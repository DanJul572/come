"use client";

import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { WishText } from "@/templates/_core/components/WishText";
import { WishSender, type WishListProps } from "./WishTable";

/** Below 1024 px: one card per wish instead of the table, actions at least 44 × 44 px (rule 28). */
export function WishCardList({ items, canManage, pendingId, onToggleHidden, onDelete }: WishListProps) {
  return (
    <ul className="divide-y rounded-lg border bg-background">
      {items.map((wish) => (
        <li key={wish.id} className={wish.isHidden ? "space-y-2 bg-muted/40 p-4" : "space-y-2 p-4"}>
          <div className="flex items-start justify-between gap-3">
            <WishSender wish={wish} />
            <p className="shrink-0 text-xs text-muted-foreground">{formatDateTime(wish.sentAt)}</p>
          </div>
          <div>
            <WishText
              text={wish.message}
              lines={3}
              className="text-sm"
              buttonClassName="min-h-11 text-sm font-medium text-primary underline underline-offset-2"
            />
          </div>
          {canManage ? (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                className="h-11"
                disabled={pendingId === wish.id}
                onClick={() => onToggleHidden(wish)}
                aria-label={`${wish.isHidden ? "Tampilkan" : "Sembunyikan"} ucapan ${wish.name}`}
              >
                {wish.isHidden ? "Tampilkan" : "Sembunyikan"}
              </Button>
              <Button
                variant="outline"
                className="h-11 text-destructive"
                onClick={() => onDelete(wish)}
                aria-label={`Hapus ucapan ${wish.name}`}
              >
                Hapus
              </Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
