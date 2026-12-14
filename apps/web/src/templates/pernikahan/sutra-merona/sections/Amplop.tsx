import { CopyButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** The flap of an envelope: two thin lines meeting in the middle, across the top of a card. */
function EnvelopeFlap() {
  return (
    <svg
      viewBox="0 0 300 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-8 w-full text-(--tpl-line)"
    >
      <path d="M0 0 L150 38 L300 0" fill="var(--tpl-blush)" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Tanda Kasih" label="Amplop Digital" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      <div className="space-y-5">
        {data.rekening.map((account, index) => (
          <div key={index} className="relative overflow-hidden border border-(--tpl-line) bg-(--tpl-white) px-5 pt-12 pb-6">
            <EnvelopeFlap />
            <p className="tpl-label">{account.namaBank}</p>
            <p className="mt-2 text-2xl font-medium tracking-[0.12em] tabular-nums">{account.nomor}</p>
            <p className="mt-1 text-(--tpl-muted) italic">a.n. {account.atasNama}</p>
            <CopyButton text={account.nomor} className="tpl-button mt-5">
              Salin Nomor
            </CopyButton>
          </div>
        ))}

        {data.qris ? (
          <div className="border border-(--tpl-line) bg-(--tpl-white) p-6">
            <p className="tpl-label mb-4">QRIS</p>
            <img src={data.qris.url} alt="Kode QRIS" loading="lazy" className="mx-auto w-full max-w-60 bg-white p-2" />
          </div>
        ) : null}

        {data.alamatKado ? (
          <div className="relative overflow-hidden border border-(--tpl-line) bg-(--tpl-white) px-5 pt-12 pb-6">
            <EnvelopeFlap />
            <p className="tpl-label">Kirim Kado</p>
            <p className="mt-3 font-medium">{data.alamatKado.penerima}</p>
            <p className="mt-1 whitespace-pre-line text-(--tpl-muted)">{data.alamatKado.alamat}</p>
            {data.alamatKado.telepon ? <p className="mt-1 text-(--tpl-muted)">{data.alamatKado.telepon}</p> : null}
            <CopyButton
              text={[data.alamatKado.penerima, data.alamatKado.alamat, data.alamatKado.telepon].filter(Boolean).join("\n")}
              className="tpl-button mt-5"
            >
              Salin Alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
