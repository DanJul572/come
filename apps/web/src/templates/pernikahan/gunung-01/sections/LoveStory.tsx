import type { SectionProps } from "@/templates/_core";
import { SummitMark } from "../components/Ornaments";
import { SectionHeading } from "../components/SectionHeading";

/** Chapters as posts on a hiking trail: a dashed path joins them, a summit flag marks each. */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Jalur Kami" title="Love Story" />
      <ol>
        {data.items.map((story, index) => (
          <li key={index} className="flex flex-col items-center">
            {index > 0 ? <span aria-hidden="true" className="tpl-trail my-5 block h-14" /> : null}
            <SummitMark />
            <p className="tpl-post mt-3">Pos {index + 1}</p>
            {story.waktu ? <p className="tpl-label mt-3">{story.waktu}</p> : null}
            <h3 className="tpl-display tpl-title mt-2 text-2xl">{story.judul}</h3>
            {story.foto ? (
              <img
                src={story.foto.url}
                alt={story.judul}
                loading="lazy"
                className="tpl-rounded mt-6 aspect-4/3 w-full object-cover"
              />
            ) : null}
            <p className="mt-5 max-w-sm whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
