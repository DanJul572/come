"use client";

import type { RsvpItem } from "@come/shared";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import type { RsvpScope } from "../api/rsvp.api";
import { useDeleteRsvp } from "../queries/mutations";

interface DeleteRsvpDialogProps {
  scope: RsvpScope;
  rsvp: RsvpItem;
  onClose: () => void;
}

/** Admin only, e.g. spam from a free link (docs/features/09-rsvp.md rules 12 and 17). */
export function DeleteRsvpDialog({ scope, rsvp, onClose }: DeleteRsvpDialogProps) {
  const remove = useDeleteRsvp(scope);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus RSVP ini?"
      description={
        <>
          Konfirmasi kehadiran dari <strong className="text-foreground">{rsvp.name}</strong> dihapus permanen dan tidak
          lagi dihitung di rekap.
          {rsvp.registered ? " Tamu ini akan kembali tercatat belum merespons." : null}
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
          onClick={() => remove.mutate(rsvp.id, { onSuccess: onClose })}
        >
          {remove.isPending ? "Menghapus…" : "Hapus"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
