import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Chapters one under the other, joined by a thin vertical line. */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Perjalanan Kami" title="Love Story" />
      <ol>
        {data.items.map((story, index) => (
          <li key={index} className="flex flex-col items-center">
            {index > 0 ? <span aria-hidden="true" className="my-8 block h-14 w-px bg-(--tpl-line)" /> : null}
            {story.waktu ? <p className="tpl-label">{story.waktu}</p> : null}
            <h3 className="tpl-display mt-3 text-2xl">{story.judul}</h3>
            {story.foto ? (
              <div className="tpl-mat mt-7 w-full">
                <img
                  src={story.foto.url}
                  alt={story.judul}
                  loading="lazy"
                  className="tpl-photo aspect-4/3 w-full object-cover"
                />
              </div>
            ) : null}
            <p className="mt-6 max-w-sm whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
