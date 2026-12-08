import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section">
      <SectionHeading eyebrow="Perjalanan Kami" title="Love Story" />
      <ol className="relative mx-auto max-w-sm border-l border-(--tpl-gold-soft) text-left">
        {data.items.map((story, index) => (
          <li key={index} className="relative mb-10 pl-7 last:mb-0">
            <span className="absolute top-1.5 -left-[7px] size-3.5 rounded-full border border-(--tpl-gold) bg-(--tpl-bg)" />
            {story.waktu ? <p className="tpl-eyebrow">{story.waktu}</p> : null}
            <h3 className="mt-1 text-xl font-semibold">{story.judul}</h3>
            {story.foto ? (
              <img
                src={story.foto.url}
                alt={story.judul}
                loading="lazy"
                className="mt-3 aspect-4/3 w-full rounded-xl object-cover"
              />
            ) : null}
            <p className="mt-2 whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
