import { EventDateTime, MapsButton, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Each event on a green direction sign pointing right, the place written under it. */
export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section tpl-section--paper-deep">
      <SectionHeading label="Waktu & tempat" title="Rangkaian Acara" />
      <div className="space-y-12">
        {data.items.map((event, index) => (
          <article key={index}>
            <div className="tpl-direction">
              <h3 className="tpl-display text-[1.875rem] leading-none font-bold uppercase">{event.namaAcara}</h3>
              <EventDateTime
                event={event}
                className="mt-3 space-y-0.5"
                dateClassName="font-semibold"
                timeClassName="text-sm opacity-85"
              />
            </div>
            <div className="tpl-venue">
              <p className="font-bold">{event.namaTempat}</p>
              <p className="mt-1 text-sm whitespace-pre-line text-(--tpl-muted)">{event.alamat}</p>
              <MapsButton url={event.linkMaps} className="tpl-button mt-5">
                Lihat Lokasi
              </MapsButton>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
