import { EventDateTime, MapsButton, type SectionProps } from "@/templates/_core";
import { SummitMark } from "../components/Ornaments";
import { SectionHeading } from "../components/SectionHeading";

export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Titik Kumpul" title="Rangkaian Acara" />
      <div className="space-y-6">
        {data.items.map((event, index) => (
          <article key={index} className="tpl-card px-6 py-10">
            <SummitMark className="mx-auto mb-4" />
            <h3 className="tpl-display tpl-title text-[1.75rem]">{event.namaAcara}</h3>
            <EventDateTime
              event={event}
              className="mt-5 space-y-1"
              dateClassName="font-semibold"
              timeClassName="text-sm text-(--tpl-muted)"
            />
            <span className="tpl-rule my-6" aria-hidden="true" />
            <p className="font-semibold">{event.namaTempat}</p>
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
