import { CopyButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Tanda Kasih" title="Amplop Digital" />
      {data.teksPengantar ? <p className="mx-auto mb-12 max-w-xs text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      <div className="space-y-5">
        {data.rekening.map((account, index) => (
          <div key={index} className="tpl-card tpl-card--deep px-6 py-8">
            <p className="tpl-label">{account.namaBank}</p>
            <p className="tpl-display mt-4 text-[1.625rem] tracking-[0.06em] break-all tabular-nums">{account.nomor}</p>
            <p className="mt-2 text-sm text-(--tpl-muted)">a.n. {account.atasNama}</p>
            <CopyButton text={account.nomor} className="tpl-button tpl-button--solid mt-6">
              Salin Nomor
            </CopyButton>
          </div>
        ))}

        {data.qris ? (
          <div className="tpl-card px-6 py-8">
            <p className="tpl-label">QRIS</p>
            <img
              src={data.qris.url}
              alt="Kode QRIS"
              loading="lazy"
              className="mx-auto mt-6 w-full max-w-56 rounded-xl bg-white p-2"
            />
          </div>
        ) : null}

        {data.alamatKado ? (
          <div className="tpl-card px-6 py-8">
            <p className="tpl-label">Kirim Kado</p>
            <p className="mt-4 font-semibold">{data.alamatKado.penerima}</p>
            <p className="mt-1 text-sm whitespace-pre-line text-(--tpl-muted)">{data.alamatKado.alamat}</p>
            {data.alamatKado.telepon ? <p className="mt-1 text-sm text-(--tpl-muted)">{data.alamatKado.telepon}</p> : null}
            <CopyButton
              text={[data.alamatKado.penerima, data.alamatKado.alamat, data.alamatKado.telepon].filter(Boolean).join("\n")}
              className="tpl-button mt-6"
            >
              Salin Alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
