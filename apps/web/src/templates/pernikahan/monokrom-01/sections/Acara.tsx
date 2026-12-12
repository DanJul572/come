import { EventDateTime, MapsButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Waktu & Tempat" title="Rangkaian Acara" />
      <div className="space-y-6">
        {data.items.map((event, index) => (
          <article key={index} className="border border-(--tpl-line) px-6 py-10">
            <h3 className="tpl-display text-[1.75rem]">{event.namaAcara}</h3>
            <span className="tpl-hairline my-6" aria-hidden="true" />
            <EventDateTime
              event={event}
              className="space-y-1"
              dateClassName="font-medium"
              timeClassName="text-sm text-(--tpl-muted)"
            />
            <p className="mt-6 font-medium">{event.namaTempat}</p>
            <p className="mt-1 text-sm whitespace-pre-line text-(--tpl-muted)">{event.alamat}</p>
            <MapsButton url={event.linkMaps} className="tpl-button mt-8">
              Lihat Lokasi
            </MapsButton>
          </article>
        ))}
      </div>
    </section>
  );
}
