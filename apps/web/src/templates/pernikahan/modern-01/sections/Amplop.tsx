import { CopyButton, type SectionProps } from "@/templates/_core";
import { Copy, Gift } from "lucide-react";
import { SectionHeading } from "../components/SectionHeading";

export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  return (
    <section className="tpl-section tpl-section--surface">
      <SectionHeading label="Tanda Kasih" title="Amplop Digital" />
      {data.teksPengantar ? <p className="mb-10 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      <div className="space-y-5">
        {/* Each account as a dark card, like a bank card. */}
        {data.rekening.map((account, index) => (
          <div key={index} className="relative overflow-hidden bg-(--tpl-ink) p-6 text-(--tpl-paper)">
            <span
              aria-hidden="true"
              className="absolute -top-10 -right-10 size-32 rounded-full border border-(--tpl-accent)/60"
            />
            <p className="text-xs font-medium tracking-[0.28em] uppercase opacity-80">{account.namaBank}</p>
            <p className="tpl-display mt-6 text-[1.75rem] tracking-wide break-all tabular-nums">{account.nomor}</p>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <p className="text-sm opacity-80">a.n. {account.atasNama}</p>
              <CopyButton text={account.nomor} className="tpl-button tpl-button--light px-4 py-2">
                <Copy className="size-3.5" strokeWidth={1.5} />
                Salin
              </CopyButton>
            </div>
          </div>
        ))}

        {data.qris ? (
          <div className="border border-(--tpl-line) p-6 text-center">
            <p className="tpl-kicker justify-center">QRIS</p>
            <img src={data.qris.url} alt="Kode QRIS" loading="lazy" className="mx-auto mt-5 w-full max-w-60 bg-white p-2" />
          </div>
        ) : null}

        {data.alamatKado ? (
          <div className="border border-(--tpl-line) p-6">
            <p className="tpl-kicker">
              <Gift className="size-4 text-(--tpl-accent)" strokeWidth={1.5} />
              Kirim Kado
            </p>
            <p className="mt-4 font-medium">{data.alamatKado.penerima}</p>
            <p className="mt-1 text-sm whitespace-pre-line text-(--tpl-muted)">{data.alamatKado.alamat}</p>
            {data.alamatKado.telepon ? <p className="mt-1 text-sm text-(--tpl-muted)">{data.alamatKado.telepon}</p> : null}
            <CopyButton
              text={[data.alamatKado.penerima, data.alamatKado.alamat, data.alamatKado.telepon].filter(Boolean).join("\n")}
              className="tpl-button mt-5"
            >
              <Copy className="size-3.5" strokeWidth={1.5} />
              Salin Alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
