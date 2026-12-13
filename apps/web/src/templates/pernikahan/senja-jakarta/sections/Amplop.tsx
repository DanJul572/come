import { CopyButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** One "LABEL ...... value" line of a receipt; the dots fill the space between. */
function ReceiptLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="tpl-receipt-line">
      <span>{label}</span>
      <span className="tpl-receipt-dots" aria-hidden="true" />
      <span className="text-right font-bold break-all">{value}</span>
    </p>
  );
}

/** Each account, the QRIS and the gift address as a printed receipt with a torn edge. */
export function Amplop({ data }: SectionProps<"pernikahan", "amplop">) {
  return (
    <section className="tpl-section tpl-section--dark">
      <SectionHeading label="Tanda kasih" title="Amplop Digital" />
      {data.teksPengantar ? <p className="mb-10 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      <div className="space-y-8">
        {data.rekening.map((account, index) => (
          <div key={index} className="tpl-receipt">
            <p className="tpl-receipt-title">Struk tanda kasih</p>
            <p className="tpl-receipt-sub">No. {String(index + 1).padStart(3, "0")}</p>
            <div className="tpl-receipt-rule" aria-hidden="true" />
            <ReceiptLine label="Bank" value={account.namaBank} />
            <ReceiptLine label="No. Rek" value={account.nomor} />
            <ReceiptLine label="A.n." value={account.atasNama} />
            <div className="tpl-receipt-rule" aria-hidden="true" />
            <CopyButton text={account.nomor} className="tpl-button tpl-button--solid w-full">
              Salin Nomor
            </CopyButton>
          </div>
        ))}

        {data.qris ? (
          <div className="tpl-receipt">
            <p className="tpl-receipt-title">QRIS</p>
            <p className="tpl-receipt-sub">Pindai untuk mengirim</p>
            <div className="tpl-receipt-rule" aria-hidden="true" />
            <img src={data.qris.url} alt="Kode QRIS" loading="lazy" className="mx-auto w-full max-w-56 bg-white" />
          </div>
        ) : null}

        {data.alamatKado ? (
          <div className="tpl-receipt">
            <p className="tpl-receipt-title">Kirim kado</p>
            <p className="tpl-receipt-sub">Alamat penerima</p>
            <div className="tpl-receipt-rule" aria-hidden="true" />
            <p className="font-bold">{data.alamatKado.penerima}</p>
            <p className="mt-1 text-sm whitespace-pre-line">{data.alamatKado.alamat}</p>
            {data.alamatKado.telepon ? <p className="mt-1 text-sm">{data.alamatKado.telepon}</p> : null}
            <div className="tpl-receipt-rule" aria-hidden="true" />
            <CopyButton
              text={[data.alamatKado.penerima, data.alamatKado.alamat, data.alamatKado.telepon].filter(Boolean).join("\n")}
              className="tpl-button w-full"
            >
              Salin Alamat
            </CopyButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
