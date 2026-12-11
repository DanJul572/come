"use client";

import { createOrderSchema, type CreateOrderData, type CreateOrderInput } from "@come/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { formatRupiah } from "@/shared/lib/format";
import { Alert } from "@/shared/ui/alert";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { useCreateOrder } from "../queries/useOrder";

interface CheckoutFormProps {
  templateSlug: string;
  price: number;
}

/**
 * The order form of /pesan/<template> (docs/features/16-pemesanan-online.md rule 2). On
 * success the customer goes to the order page, where the payment opens.
 */
export function CheckoutForm({ templateSlug, price }: CheckoutFormProps) {
  const router = useRouter();
  const create = useCreateOrder();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<CreateOrderInput, unknown, CreateOrderData>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: { templateSlug, customerName: "", customerPhone: "", customerEmail: "", agree: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { token } = await create.mutateAsync(values);
      router.push(`/pesanan/${token}`);
    } catch (error) {
      applyApiError(error, setError, ["customerName", "customerPhone", "customerEmail", "agree"]);
    }
  });
  const busy = isSubmitting || isSubmitSuccessful;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

      <FormField id="customerName" label="Nama" error={errors.customerName?.message}>
        <Input
          id="customerName"
          autoComplete="name"
          aria-invalid={!!errors.customerName}
          aria-describedby="customerName-error"
          {...register("customerName")}
        />
      </FormField>

      <FormField id="customerPhone" label="Nomor WhatsApp" error={errors.customerPhone?.message}>
        <Input
          id="customerPhone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0812-3456-7890"
          aria-invalid={!!errors.customerPhone}
          aria-describedby="customerPhone-error customerPhone-hint"
          {...register("customerPhone")}
        />
        <p id="customerPhone-hint" className="text-xs text-ink-soft">
          Link halaman kelola dan PIN bisa kamu kirim ke nomor ini setelah bayar.
        </p>
      </FormField>

      <FormField id="customerEmail" label="Email (opsional)" error={errors.customerEmail?.message}>
        <Input
          id="customerEmail"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.customerEmail}
          aria-describedby="customerEmail-error"
          {...register("customerEmail")}
        />
      </FormField>

      <div className="space-y-1">
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-clay"
            aria-invalid={!!errors.agree}
            aria-describedby="agree-error"
            {...register("agree")}
          />
          <span>
            Saya setuju dengan{" "}
            <Link href="/syarat-ketentuan" target="_blank" className="text-clay underline underline-offset-4">
              Syarat &amp; Ketentuan
            </Link>{" "}
            dan{" "}
            <Link href="/kebijakan-refund" target="_blank" className="text-clay underline underline-offset-4">
              Kebijakan Refund
            </Link>
            .
          </span>
        </label>
        {errors.agree ? (
          <p id="agree-error" className="text-sm text-destructive">
            {errors.agree.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-clay px-5 text-base font-semibold text-white hover:bg-clay-deep disabled:opacity-60"
      >
        {busy ? "Memproses…" : `Bayar ${formatRupiah(price)}`}
      </button>
    </form>
  );
}
