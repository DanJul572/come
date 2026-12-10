"use client";

import { defaultPaymentAmount, type PaymentItem } from "@come/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { formatRupiah } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { LoadError } from "@/shared/ui/load-error";
import { formatPaidAt } from "../lib/format";
import { usePayments } from "../queries/usePayments";
import { DeletePaymentDialog } from "./DeletePaymentDialog";
import { PaymentFormDialog } from "./PaymentFormDialog";
import { PaymentCardList, PaymentTable } from "./PaymentList";
import { ProofDialog } from "./ProofDialog";

type Open =
  | { kind: "create" }
  | { kind: "edit"; payment: PaymentItem }
  | { kind: "delete"; payment: PaymentItem }
  | { kind: "proof"; payment: PaymentItem }
  | null;

interface PaymentTabProps {
  invitationId: string;
  /** After a payment was recorded, changed or deleted: the invitation's paymentCount changed. */
  onChanged?: () => void;
}

/**
 * Tab Pembayaran (docs/features/12-pembayaran.md §8): the summary, the list of payments
 * made outside the app, and recording / changing / deleting them. Admin only.
 */
export function PaymentTab({ invitationId, onChanged }: PaymentTabProps) {
  const payments = usePayments(invitationId);
  const wide = useMediaQuery("(min-width: 640px)");
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  if (payments.isPending) return <p className="text-sm text-muted-foreground">Memuat…</p>;
  if (payments.isError) {
    return <LoadError message={payments.error.message} onRetry={() => void payments.refetch()} />;
  }

  const { items, total, count, templatePrice } = payments.data;
  const listProps = {
    items,
    onShowProof: (payment: PaymentItem) => setOpen({ kind: "proof", payment }),
    onEdit: (payment: PaymentItem) => setOpen({ kind: "edit", payment }),
    onDelete: (payment: PaymentItem) => setOpen({ kind: "delete", payment }),
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <span className="text-muted-foreground">Harga template saat ini </span>
          <span className="font-medium tabular-nums">{formatRupiah(templatePrice)}</span>
          <span className="text-muted-foreground"> · Total tercatat </span>
          <span className="font-medium tabular-nums">{formatRupiah(total)}</span>
          <span className="text-muted-foreground"> ({count} pembayaran)</span>
        </p>
        <Button onClick={() => setOpen({ kind: "create" })}>
          <Plus />
          Catat Pembayaran
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Belum ada catatan pembayaran. Pembayaran terjadi di luar aplikasi (transfer, tunai); catat di sini untuk rekap
          pendapatan. Mencatat pembayaran tidak mengaktifkan undangan.
        </div>
      ) : wide ? (
        <PaymentTable {...listProps} />
      ) : (
        <PaymentCardList {...listProps} />
      )}

      {open?.kind === "create" ? (
        <PaymentFormDialog
          invitationId={invitationId}
          defaultAmount={defaultPaymentAmount(templatePrice, total)}
          onClose={close}
          onChanged={onChanged}
        />
      ) : null}
      {open?.kind === "edit" ? (
        <PaymentFormDialog
          invitationId={invitationId}
          payment={open.payment}
          defaultAmount={open.payment.amount}
          onClose={close}
          onChanged={onChanged}
        />
      ) : null}
      {open?.kind === "delete" ? (
        <DeletePaymentDialog invitationId={invitationId} payment={open.payment} onClose={close} onChanged={onChanged} />
      ) : null}
      {open?.kind === "proof" && open.payment.proof ? (
        <ProofDialog
          proof={open.payment.proof}
          title={`${formatRupiah(open.payment.amount)} · ${formatPaidAt(open.payment.paidAt)}`}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
