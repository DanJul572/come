"use client";

import type { GuestItem } from "@come/shared";
import { formatThousands } from "@/shared/lib/format";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import type { GuestScope } from "../api/guest.api";
import { useDeleteGuests } from "../queries/mutations";

interface DeleteGuestsDialogProps {
  scope: GuestScope;
  /** One guest (its name is shown) or several (the count is shown), rules 26–27. */
  guests: GuestItem[];
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteGuestsDialog({ scope, guests, onClose, onDeleted }: DeleteGuestsDialogProps) {
  const remove = useDeleteGuests(scope);
  const single = guests.length === 1 ? guests[0] : undefined;

  return (
    <Dialog
      open
      onClose={onClose}
      title={single ? "Hapus tamu ini?" : `Hapus ${formatThousands(guests.length)} tamu?`}
      description={
        <>
          {single ? (
            <>
              <strong className="text-foreground">{single.name}</strong> ({single.phoneDisplay}) dihapus dari daftar tamu.
            </>
          ) : (
            <>{formatThousands(guests.length)} tamu yang dipilih dihapus dari daftar tamu.</>
          )}{" "}
          Link personalnya tidak bisa dipakai lagi. Konfirmasi kehadiran yang sudah dikirim tetap tersimpan sebagai tamu
          tidak terdaftar.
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
          onClick={() => remove.mutate({ ids: guests.map((guest) => guest.id) }, { onSuccess: onDeleted })}
        >
          {remove.isPending ? "Menghapus…" : "Hapus"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
