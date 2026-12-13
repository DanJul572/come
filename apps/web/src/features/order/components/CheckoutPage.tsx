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
    <main className="mx-auto max-w-md space-y-8 px-5 py-10 sm:py-14">
      <div>
        <p className="site-label">Pemesanan</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.1] sm:text-5xl">Pesan undangan</h1>
        <span className="site-hairline mt-5" aria-hidden />
      </div>

      <section className="flex items-center gap-4 border border-ink p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static thumbnail */}
        <img src={template.thumbnailUrl} alt="" className="h-24 w-16 shrink-0 border border-line object-cover" />
        <div className="min-w-0 flex-1">
          <p className="site-label text-[0.625rem]">{template.categoryLabel}</p>
          <p className="mt-0.5 truncate font-display text-2xl leading-tight">{template.name}</p>
          <p className="font-semibold">{formatRupiah(template.price)}</p>
          <Link href={template.demoPath} className="site-link text-sm">
            Lihat demo
          </Link>
        </div>
      </section>

      <ul className="space-y-2.5 text-sm text-ink/90">
        {STEPS.map((step) => (
          <li key={step} className="flex gap-3">
            <Check className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            {step}
          </li>
        ))}
      </ul>

      <section className="border border-line p-5 sm:p-6">
        <CheckoutForm templateSlug={template.slug} price={template.price} />
      </section>
    </main>
  );
}
