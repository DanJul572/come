"use client";

import type { WishItem } from "@come/shared";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import type { WishScope } from "../api/wish.api";
import { useDeleteWish } from "../queries/mutations";

interface DeleteWishDialogProps {
  scope: WishScope;
  wish: WishItem;
  onClose: () => void;
}

/** Permanent delete, named (docs/features/17-ucapan.md rule 23). */
export function DeleteWishDialog({ scope, wish, onClose }: DeleteWishDialogProps) {
  const remove = useDeleteWish(scope);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus ucapan ini?"
      description={
        <>
          Hapus ucapan dari <strong className="text-foreground [overflow-wrap:anywhere]">{wish.name}</strong>? Ucapan
          yang dihapus tidak bisa dikembalikan.
        </>
      }
    >
      {remove.error ? <Alert variant="error">{remove.error.message}</Alert> : null}
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={remove.isPending}>
          Batal
        </Button>
        <Button
          className="bg-destructive text-white hover:bg-destructive/90"
          disabled={remove.isPending}
          onClick={() => remove.mutate(wish.id, { onSuccess: onClose })}
        >
          {remove.isPending ? "Menghapus…" : "Hapus"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
