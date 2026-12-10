import { EventDateTime, MapsButton, type SectionProps } from "@/templates/_core";
import { MapPin } from "lucide-react";
import { dayOfMonth } from "../components/format";
import { SectionHeading } from "../components/SectionHeading";

export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Waktu & Tempat" title="Rangkaian Acara" />
      <div>
        {data.items.map((event, index) => {
          const day = dayOfMonth(event.tanggal);
          return (
            <article key={index} className="grid grid-cols-[4.5rem_1fr] gap-5 border-t border-(--tpl-line) py-8">
              <p
                aria-hidden="true"
                className="tpl-display text-[3.75rem] leading-none text-(--tpl-accent) tabular-nums"
              >
                {day || "–"}
              </p>
              <div className="min-w-0">
                <h3 className="tpl-display text-[1.75rem]">{event.namaAcara}</h3>
                <EventDateTime
                  event={event}
                  className="mt-3 space-y-0.5 text-sm"
                  dateClassName="font-medium"
                  timeClassName="text-(--tpl-muted)"
                />
                <p className="mt-4 font-medium">{event.namaTempat}</p>
                <p className="mt-1 text-sm whitespace-pre-line text-(--tpl-muted)">{event.alamat}</p>
                <MapsButton url={event.linkMaps} className="tpl-button mt-5">
                  <MapPin className="size-3.5" strokeWidth={1.5} />
                  Lihat Lokasi
                </MapsButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
