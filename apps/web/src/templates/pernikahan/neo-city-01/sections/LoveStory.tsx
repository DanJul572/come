import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Chapters as stations on a metro line: a neon track on the left with a stop per chapter. */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section tpl-section--grid">
      <SectionHeading label="Rute Kami" title="Love Story" />
      <ol className="tpl-metro text-left">
        {data.items.map((story, index) => (
          <li key={index} className="tpl-metro-stop">
            <p className="tpl-station">Stasiun {String(index + 1).padStart(2, "0")}</p>
            {story.waktu ? <p className="tpl-label tpl-label--cyan mt-3">{story.waktu}</p> : null}
            <h3 className="tpl-display tpl-title mt-2 text-xl">{story.judul}</h3>
            {story.foto ? (
              <img
                src={story.foto.url}
                alt={story.judul}
                loading="lazy"
                className="tpl-rounded mt-5 aspect-4/3 w-full object-cover"
              />
            ) : null}
            <p className="mt-4 whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
