import { EventDateTime, MapsButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section tpl-section--tinted">
      <SectionHeading eyebrow="Waktu & Tempat" title="Rangkaian Acara" />
      <div className="space-y-6">
        {data.items.map((event, index) => (
          <article key={index} className="tpl-card">
            <h3 className="tpl-script text-4xl">{event.namaAcara}</h3>
            <EventDateTime
              event={event}
              className="mt-4 space-y-1"
              dateClassName="text-lg font-semibold"
              timeClassName="text-(--tpl-muted)"
            />
            <div className="mx-auto my-5 h-px w-16 bg-(--tpl-gold-soft)" />
            <p className="font-semibold">{event.namaTempat}</p>
            <p className="mt-1 text-(--tpl-muted) whitespace-pre-line">{event.alamat}</p>
            <MapsButton url={event.linkMaps} className="tpl-button mt-6">
              Lihat Lokasi
            </MapsButton>
          </article>
        ))}
      </div>
    </section>
  );
}
