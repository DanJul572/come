"use client";

import { PAYMENT_METHOD_LABELS, type PaymentItem } from "@come/shared";
import { Lock, Pencil, Trash2 } from "lucide-react";
import { formatRupiah } from "@/shared/lib/format";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { formatPaidAt } from "../lib/format";

export interface PaymentListProps {
  items: PaymentItem[];
  onShowProof: (payment: PaymentItem) => void;
  onEdit: (payment: PaymentItem) => void;
  onDelete: (payment: PaymentItem) => void;
}

function ProofButton({ payment, onShowProof }: { payment: PaymentItem; onShowProof: PaymentListProps["onShowProof"] }) {
  if (!payment.proof) return <span className="text-sm text-muted-foreground">—</span>;
  return (
    <button
      type="button"
      onClick={() => onShowProof(payment)}
      className="block size-10 overflow-hidden rounded border outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Lihat bukti bayar ${formatRupiah(payment.amount)} tanggal ${formatPaidAt(payment.paidAt)}`}
    >
      <img src={payment.proof.url} alt="" className="size-full object-cover" />
    </button>
  );
}

function ActionsMenu({ payment, onEdit, onDelete }: Pick<PaymentListProps, "onEdit" | "onDelete"> & { payment: PaymentItem }) {
  // Recorded from a paid online order: no edit or delete (fitur 16 rule 14).
  if (payment.locked) {
    return (
      <span
        className="inline-flex size-9 items-center justify-center text-muted-foreground"
        title="Dicatat otomatis dari pesanan online, tidak bisa diubah"
      >
        <Lock className="size-4" />
        <span className="sr-only">Dicatat otomatis dari pesanan online, tidak bisa diubah</span>
      </span>
    );
  }
  return (
    <DropdownMenu
      label={`Aksi untuk pembayaran ${formatRupiah(payment.amount)} tanggal ${formatPaidAt(payment.paidAt)}`}
      items={[
        { label: "Ubah", icon: Pencil, onSelect: () => onEdit(payment) },
        { label: "Hapus", icon: Trash2, onSelect: () => onDelete(payment), destructive: true },
      ]}
    />
  );
}

/** From 640 px (§8): date, amount, method, note on one line (full on hover), proof, ⋯ menu. */
export function PaymentTable({ items, onShowProof, onEdit, onDelete }: PaymentListProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal bayar</TableHead>
          <TableHead className="text-right">Nominal</TableHead>
          <TableHead>Metode</TableHead>
          <TableHead>Catatan</TableHead>
          <TableHead>Bukti</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Aksi</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell className="whitespace-nowrap">{formatPaidAt(payment.paidAt)}</TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
              {formatRupiah(payment.amount)}
            </TableCell>
            <TableCell>{PAYMENT_METHOD_LABELS[payment.method]}</TableCell>
            <TableCell className="max-w-64">
              {payment.note ? (
                <p className="truncate" title={payment.note}>
                  {payment.note}
                </p>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell className="py-1.5">
              <ProofButton payment={payment} onShowProof={onShowProof} />
            </TableCell>
            <TableCell className="text-right">
              <ActionsMenu payment={payment} onEdit={onEdit} onDelete={onDelete} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Below 640 px: one card per payment, no sideways scrolling (§8). */
export function PaymentCardList({ items, onShowProof, onEdit, onDelete }: PaymentListProps) {
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((payment) => (
        <li key={payment.id} className="flex items-start gap-3 p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold tabular-nums">{formatRupiah(payment.amount)}</p>
            <p className="text-sm text-muted-foreground">
              {formatPaidAt(payment.paidAt)} · {PAYMENT_METHOD_LABELS[payment.method]}
            </p>
            {payment.note ? <p className="text-sm break-words">{payment.note}</p> : null}
          </div>
          <ProofButton payment={payment} onShowProof={onShowProof} />
          <ActionsMenu payment={payment} onEdit={onEdit} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}
