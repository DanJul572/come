"use client";

import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_NOTE_MAX_LENGTH,
  PAYMENT_PAID_AT_MIN,
  parseRupiahInput,
  paymentInputSchema,
  todayWib,
  type Image,
  type PaymentInput,
  type PaymentItem,
  type PaymentMethod,
} from "@come/shared";
import { useState } from "react";
import { Controller, useForm, useWatch, type Path } from "react-hook-form";
import { ImageField, MediaUploadScope } from "@/features/media";
import { formatRupiah } from "@/shared/lib/format";
import { ApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { useCreatePayment, useUpdatePayment } from "../queries/mutations";

interface PaymentFormDialogProps {
  invitationId: string;
  /** The payment to change; undefined = record a new one. */
  payment?: PaymentItem | undefined;
  /** Amount a NEW payment starts with (rule 11); null = empty. */
  defaultAmount: number | null;
  onClose: () => void;
  onChanged?: (() => void) | undefined;
}

interface FormValues {
  amount: number | null;
  paidAt: string;
  method: PaymentMethod;
  note: string;
  proof: Image | null;
}

const FIELDS = ["amount", "paidAt", "method", "note", "proof"] as const satisfies readonly Path<FormValues>[];

/** The API names the proof field proofMediaId; the form calls it proof. */
function fieldOf(path: string): Path<FormValues> | null {
  if (path === "proofMediaId") return "proof";
  return (FIELDS as readonly string[]).includes(path) ? (path as Path<FormValues>) : null;
}

/** "Catat Pembayaran" / "Ubah Pembayaran" (docs/features/12-pembayaran.md §8). */
export function PaymentFormDialog(props: PaymentFormDialogProps) {
  return (
    <Dialog open onClose={props.onClose} title={props.payment ? "Ubah Pembayaran" : "Catat Pembayaran"}>
      <PaymentForm {...props} />
    </Dialog>
  );
}

function PaymentForm({ invitationId, payment, defaultAmount, onClose, onChanged }: PaymentFormDialogProps) {
  const create = useCreatePayment(invitationId, onChanged);
  const update = useUpdatePayment(invitationId, payment?.id ?? "", onChanged);
  const [uploading, setUploading] = useState(false);
  const today = todayWib();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      amount: payment?.amount ?? defaultAmount,
      paidAt: payment?.paidAt ?? today,
      // ONLINE payments are never edited here (fitur 16 rule 14).
      method: payment && payment.method !== "ONLINE" ? payment.method : "TRANSFER",
      note: payment?.note ?? "",
      proof: payment?.proof ?? null,
    },
  });
  const note = useWatch({ control, name: "note" });

  const onSubmit = handleSubmit(async (values) => {
    // The same schema as the API (rules 2–6), so mistakes show before a request.
    const body: PaymentInput = {
      amount: values.amount ?? Number.NaN,
      paidAt: values.paidAt,
      method: values.method,
      note: values.note,
      proofMediaId: values.proof?.mediaId ?? null,
    };
    const checked = paymentInputSchema.safeParse(body);
    if (!checked.success) {
      for (const issue of checked.error.issues) {
        const field = fieldOf(String(issue.path[0]));
        if (field) setError(field, { type: "client", message: issue.message });
      }
      return;
    }
    try {
      if (payment) await update.mutateAsync(body);
      else await create.mutateAsync(body);
      onClose();
    } catch (error) {
      // Field errors under their field (proofMediaId → proof), anything else above the form.
      const details = error instanceof ApiError ? error.details : [];
      const known = details.flatMap((detail) => {
        const field = fieldOf(detail.path);
        return field ? [{ field, message: detail.message }] : [];
      });
      for (const { field, message } of known) setError(field, { type: "server", message });
      if (known.length === 0) {
        const message = error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
        setError("root.server", { type: "server", message });
      }
    }
  });

  const busy = isSubmitting || uploading;

  return (
    <MediaUploadScope invitationId={invitationId} onBusyChange={setUploading}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

        <FormField id="payment-amount" label="Nominal" error={errors.amount?.message}>
          <Controller
            control={control}
            name="amount"
            render={({ field }) => (
              <Input
                id="payment-amount"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Rp150.000"
                value={field.value === null ? "" : formatRupiah(field.value)}
                onChange={(event) => field.onChange(parseRupiahInput(event.target.value))}
                onBlur={field.onBlur}
                ref={field.ref}
                aria-invalid={!!errors.amount}
                aria-describedby="payment-amount-error"
                className="tabular-nums"
              />
            )}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="payment-paid-at" label="Tanggal bayar" error={errors.paidAt?.message}>
            <Input
              id="payment-paid-at"
              type="date"
              min={PAYMENT_PAID_AT_MIN}
              max={today}
              aria-invalid={!!errors.paidAt}
              aria-describedby="payment-paid-at-error"
              {...register("paidAt")}
            />
          </FormField>

          <FormField id="payment-method" label="Metode" error={errors.method?.message}>
            <Select id="payment-method" aria-invalid={!!errors.method} {...register("method")}>
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField id="payment-note" label="Catatan (opsional)" error={errors.note?.message}>
          <Textarea
            id="payment-note"
            rows={3}
            maxLength={PAYMENT_NOTE_MAX_LENGTH}
            placeholder="Contoh: DP 50%, transfer dari rekening atas nama Budi"
            aria-invalid={!!errors.note}
            aria-describedby="payment-note-error payment-note-count"
            {...register("note")}
          />
          <p id="payment-note-count" className="text-right text-xs text-muted-foreground tabular-nums">
            {note.length}/{PAYMENT_NOTE_MAX_LENGTH}
          </p>
        </FormField>

        <div className="space-y-2">
          <p className="text-sm font-medium">Bukti bayar (opsional)</p>
          <Controller
            control={control}
            name="proof"
            render={({ field }) => (
              <ImageField
                id="payment-proof"
                label="Bukti bayar"
                value={field.value}
                onChange={field.onChange}
                invalid={!!errors.proof}
                describedBy="payment-proof-error"
              />
            )}
          />
          {errors.proof ? (
            <p id="payment-proof-error" className="text-sm text-destructive">
              {errors.proof.message}
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground">Hanya terlihat oleh admin.</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" disabled={busy}>
            {isSubmitting ? "Menyimpan…" : uploading ? "Mengunggah bukti…" : "Simpan"}
          </Button>
        </DialogFooter>
      </form>
    </MediaUploadScope>
  );
}
