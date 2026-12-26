import { MapsButton, formatEventTime, type SectionProps } from "@/templates/_core";
import { dateParts } from "../components/format";

/** A programme: the day in a narrow left column, the event in the right one, title above the right one. */
export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section">
      <h2 className="tpl-display tpl-title ml-24">Rangkaian Acara</h2>
      <div className="mt-14 space-y-14">
        {data.items.map((event, index) => {
          const date = dateParts(event.tanggal);
          const time = formatEventTime(event);
          return (
            <article key={index} className="flex">
              <div className="w-24 shrink-0">
                {date ? (
                  <time dateTime={event.tanggal}>
                    <span className="tpl-label block">{date.weekday}</span>
                    <span className="tpl-display mt-1 block text-[3.5rem] leading-none text-(--tpl-deep)">{date.day}</span>
                    <span className="tpl-label block">
                      {date.month}
                      <br />
                      {date.year}
                    </span>
                  </time>
                ) : null}
              </div>
              <div className="min-w-0 flex-1 border-t border-(--tpl-line) pt-5">
                <h3 className="tpl-display text-[1.75rem] break-words">{event.namaAcara}</h3>
                {time ? <p className="mt-1">{time}</p> : null}
                <p className="mt-5 font-semibold">{event.namaTempat}</p>
                <p className="whitespace-pre-line text-(--tpl-muted)">{event.alamat}</p>
                <MapsButton url={event.linkMaps} className="tpl-link mt-2">
                  Lihat lokasi
                </MapsButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
