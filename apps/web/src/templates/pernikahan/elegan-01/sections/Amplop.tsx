import { CopyButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  return (
    <section className="tpl-section tpl-section--tinted">
      <SectionHeading eyebrow="Tanda Kasih" title="Amplop Digital" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      <div className="space-y-4">
        {data.rekening.map((account, index) => (
          <div key={index} className="tpl-card">
            <p className="tpl-eyebrow">{account.namaBank}</p>
            <p className="mt-2 text-2xl font-semibold tracking-wider tabular-nums">{account.nomor}</p>
            <p className="mt-1 text-(--tpl-muted)">a.n. {account.atasNama}</p>
            <CopyButton text={account.nomor} className="tpl-button mt-4">
              Salin Nomor
            </CopyButton>
          </div>
        ))}

        {data.qris ? (
          <div className="tpl-card">
            <p className="tpl-eyebrow mb-4">QRIS</p>
            <img
              src={data.qris.url}
              alt="Kode QRIS"
              loading="lazy"
              className="mx-auto w-full max-w-60 rounded-lg bg-white p-2"
            />
          </div>
        ) : null}

        {data.alamatKado ? (
          <div className="tpl-card">
            <p className="tpl-eyebrow">Kirim Kado</p>
            <p className="mt-3 font-semibold">{data.alamatKado.penerima}</p>
            <p className="mt-1 whitespace-pre-line text-(--tpl-muted)">{data.alamatKado.alamat}</p>
            {data.alamatKado.telepon ? <p className="mt-1 text-(--tpl-muted)">{data.alamatKado.telepon}</p> : null}
            <CopyButton
              text={[data.alamatKado.penerima, data.alamatKado.alamat, data.alamatKado.telepon].filter(Boolean).join("\n")}
              className="tpl-button mt-4"
            >
              Salin Alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
