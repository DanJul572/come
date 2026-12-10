import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section tpl-section--surface">
      <SectionHeading label="Perjalanan Kami" title="Love Story" />
      <ol>
        {data.items.map((story, index) => (
          <li key={index} className="border-t border-(--tpl-line) py-8 last:pb-0">
            <div className="flex items-baseline gap-4">
              <span className="tpl-display text-3xl text-(--tpl-accent) italic tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                {story.waktu ? <p className="tpl-kicker">{story.waktu}</p> : null}
                <h3 className="tpl-display mt-1 text-2xl">{story.judul}</h3>
              </div>
            </div>
            {story.foto ? (
              <div className="tpl-frame mt-6 mr-3">
                <img src={story.foto.url} alt={story.judul} loading="lazy" className="aspect-4/3 w-full object-cover" />
              </div>
            ) : null}
            <p className="mt-5 whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
