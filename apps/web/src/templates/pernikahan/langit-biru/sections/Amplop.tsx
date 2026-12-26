import { CopyButton, type SectionProps } from "@/templates/_core";

/** Title and intro side by side; each account is its number in large type between two short rows. */
export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  const gift = data.alamatKado;
  return (
    <section className="tpl-section tpl-section--haze">
      <div className="flex items-end gap-6">
        <h2 className="tpl-display tpl-title shrink-0">
          Amplop
          <br />
          Digital
        </h2>
        {data.teksPengantar ? <p className="tpl-label min-w-0 flex-1 pb-1.5">{data.teksPengantar}</p> : null}
      </div>

      <div className="mt-14 space-y-12">
        {data.rekening.map((account, index) => (
          <div key={index}>
            <p className="font-semibold">{account.namaBank}</p>
            <p className="tpl-display mt-3 border-b border-(--tpl-deep) pb-1 text-[2.25rem] tracking-normal break-all tabular-nums">
              {account.nomor}
            </p>
            <div className="mt-1 flex items-center justify-between gap-4">
              <p className="min-w-0 text-(--tpl-muted)">a.n. {account.atasNama}</p>
              <CopyButton text={account.nomor} className="tpl-link shrink-0">
                Salin nomor
              </CopyButton>
            </div>
          </div>
        ))}

        {data.qris ? (
          <div className="flex items-end gap-4">
            <img src={data.qris.url} alt="Kode QRIS" loading="lazy" className="w-[72%] bg-white p-3" />
            <p className="tpl-label tpl-vertical">Pindai QRIS</p>
          </div>
        ) : null}

        {gift ? (
          <div className="ml-auto w-[80%]">
            <p className="tpl-display text-[1.75rem]">Kirim kado</p>
            <p className="mt-3 font-semibold">{gift.penerima}</p>
            <p className="whitespace-pre-line text-(--tpl-muted)">{gift.alamat}</p>
            {gift.telepon ? <p className="text-(--tpl-muted)">{gift.telepon}</p> : null}
            <CopyButton
              text={[gift.penerima, gift.alamat, gift.telepon].filter(Boolean).join("\n")}
              className="tpl-link mt-1"
            >
              Salin alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
