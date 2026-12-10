"use client";

import type { PaymentItem } from "@come/shared";
import { formatRupiah } from "@/shared/lib/format";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { formatPaidAt } from "../lib/format";
import { useDeletePayment } from "../queries/mutations";

interface DeletePaymentDialogProps {
  invitationId: string;
  payment: PaymentItem;
  onClose: () => void;
  onChanged?: (() => void) | undefined;
}

/** Rule 12: deleted after confirmation. The proof image is removed later by the cleanup (rule 7). */
export function DeletePaymentDialog({ invitationId, payment, onClose, onChanged }: DeletePaymentDialogProps) {
  const remove = useDeletePayment(invitationId, payment.id, onChanged);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus catatan pembayaran?"
      description={
        <>
          Catatan pembayaran <strong className="text-foreground">{formatRupiah(payment.amount)}</strong> tanggal{" "}
          <strong className="text-foreground">{formatPaidAt(payment.paidAt)}</strong> dihapus permanen.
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
          onClick={() => remove.mutate(undefined, { onSuccess: onClose })}
        >
          {remove.isPending ? "Menghapus…" : "Hapus"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
