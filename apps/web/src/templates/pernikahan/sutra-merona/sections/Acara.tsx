import { MapsButton, formatEventTime, type SectionProps } from "@/templates/_core";
import { dateParts } from "../components/format";
import { SectionHeading } from "../components/SectionHeading";

/**
 * One card per event: the name on a soft pink band, then the date as
 * "Juni | 12 | 2027" between thin lines, the time, the place and the map button.
 */
export function Acara({ data }: SectionProps<"pernikahan", "acara">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Acara" label="Waktu & Tempat" />
      <div className="space-y-8">
        {data.items.map((event, index) => {
          const date = dateParts(event.tanggal);
          const time = formatEventTime(event);
          return (
            <article key={index} className="border border-(--tpl-line) bg-(--tpl-white)">
              <h3 className="tpl-display bg-(--tpl-pink) px-4 py-3 text-[1.625rem] tracking-[0.05em] text-(--tpl-rose-deep)">
                {event.namaAcara}
              </h3>
              <div className="px-5 pt-6 pb-7">
                {date ? (
                  <>
                    <p className="tpl-label">{date.weekday}</p>
                    <time
                      dateTime={event.tanggal}
                      className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-y border-(--tpl-line) py-2"
                    >
                      <span className="text-right tracking-[0.12em] uppercase">{date.month}</span>
                      <span className="tpl-display border-x border-(--tpl-line) px-4 text-5xl text-(--tpl-rose) tabular-nums">
                        {date.day}
                      </span>
                      <span className="text-left tracking-[0.12em]">{date.year}</span>
                    </time>
                  </>
                ) : null}
                {time ? <p className="mt-4 text-(--tpl-muted)">{time}</p> : null}
                <p className="mt-5 font-medium">{event.namaTempat}</p>
                <p className="mx-auto mt-1 max-w-xs whitespace-pre-line text-(--tpl-muted)">{event.alamat}</p>
                <MapsButton url={event.linkMaps} className="tpl-button mt-6">
                  Petunjuk Lokasi
                </MapsButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
