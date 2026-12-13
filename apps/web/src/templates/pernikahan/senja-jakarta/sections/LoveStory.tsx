import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/**
 * Chapters as bus tickets in a row, swiped sideways: a perforated stub with the ticket
 * number and the time, the story on the body. The row can be scrolled with the keyboard
 * too (it is focusable).
 */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section tpl-section--green">
      <SectionHeading label="Perjalanan kami" title="Love Story" />
      {data.items.length > 1 ? (
        <p className="tpl-swipe-hint" aria-hidden="true">
          Geser karcis →
        </p>
      ) : null}
      <ol className="tpl-tickets tpl-bleed" tabIndex={0} aria-label="Cerita perjalanan kami">
        {data.items.map((story, index) => (
          <li key={index} className="tpl-ticket">
            <div className="tpl-ticket-stub">
              <span className="tpl-ticket-no tpl-display">{String(index + 1).padStart(2, "0")}</span>
              {story.waktu ? <span className="tpl-ticket-time">{story.waktu}</span> : null}
            </div>
            <div className="tpl-ticket-body">
              <p className="tpl-ticket-kind">Karcis perjalanan</p>
              <h3 className="tpl-display mt-1 text-[1.625rem] leading-[1.05] font-bold uppercase">{story.judul}</h3>
              {story.foto ? (
                <img
                  src={story.foto.url}
                  alt={story.judul}
                  loading="lazy"
                  className="mt-4 aspect-4/3 w-full rounded-sm object-cover"
                />
              ) : null}
              <p className="mt-3 text-[0.9375rem] whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
