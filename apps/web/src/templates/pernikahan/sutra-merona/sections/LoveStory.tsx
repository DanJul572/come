import type { SectionProps } from "@/templates/_core";
import { toRoman } from "../components/format";
import { SectionHeading } from "../components/SectionHeading";

/** Centred chapters numbered I, II, III, joined by a short vertical line. */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Kisah Kami" label="Perjalanan Cinta" />
      <ol className="mx-auto max-w-sm">
        {data.items.map((story, index) => (
          <li key={index} className="flex flex-col items-center">
            {index > 0 ? <span className="my-4 h-10 w-px bg-(--tpl-line)" aria-hidden="true" /> : null}
            <span className="tpl-display flex size-12 items-center justify-center rounded-full bg-(--tpl-pink) text-lg text-(--tpl-rose-deep)">
              {toRoman(index + 1)}
            </span>
            {story.waktu ? <p className="tpl-label mt-4">{story.waktu}</p> : null}
            <h3 className="tpl-display mt-2 text-[1.75rem]">{story.judul}</h3>
            {story.foto ? (
              <img
                src={story.foto.url}
                alt={story.judul}
                loading="lazy"
                className="mt-4 aspect-4/3 w-full border-4 border-(--tpl-white) object-cover shadow-[0_0_0_1px_var(--tpl-line)]"
              />
            ) : null}
            <p className="mt-3 whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
