import type { CatalogTemplate } from "@come/shared";
import { Check } from "lucide-react";
import Link from "next/link";
import { formatRupiah } from "@/shared/lib/format";
import { CheckoutForm } from "./CheckoutForm";

const STEPS = [
  "Bayar lewat QRIS, transfer virtual account, GoPay, atau ShopeePay.",
  "Langsung dapat link halaman kelola dan PIN.",
  "Isi data undangan sendiri, cek pratinjau, lalu terbitkan.",
];

/** /pesan/<template> (docs/features/16-pemesanan-online.md §8). Server component, mobile-first. */
export function CheckoutPage({ template }: { template: CatalogTemplate }) {
  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-8 sm:py-12">
      <h1 className="font-display text-3xl leading-tight font-semibold sm:text-4xl">Pesan undangan</h1>

      <section className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static thumbnail */}
        <img src={template.thumbnailUrl} alt="" className="h-24 w-16 shrink-0 rounded-md object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-soft">{template.categoryLabel}</p>
          <p className="truncate text-lg font-semibold">{template.name}</p>
          <p className="font-medium text-clay">{formatRupiah(template.price)}</p>
          <Link href={template.demoPath} className="text-sm text-clay underline underline-offset-4">
            Lihat demo
          </Link>
        </div>
      </section>

      <ul className="space-y-2 text-sm text-ink/90">
        {STEPS.map((step) => (
          <li key={step} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-clay" />
            {step}
          </li>
        ))}
      </ul>

      <section className="rounded-2xl border border-ink/10 bg-white p-4 sm:p-5">
        <CheckoutForm templateSlug={template.slug} price={template.price} />
      </section>
    </main>
  );
}
