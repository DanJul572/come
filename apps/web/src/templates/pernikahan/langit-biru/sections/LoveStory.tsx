import type { SectionProps } from "@/templates/_core";

/** Centred title, then chapters that step from the left side to the right side and back. */
export function LoveStory({ data }: SectionProps<"pernikahan", "love_story">) {
  return (
    <section className="tpl-section tpl-section--haze">
      <h2 className="tpl-display tpl-title text-center">Perjalanan Kami</h2>
      <ol className="mt-16 space-y-14">
        {data.items.map((story, index) => (
          <li key={index} className={`w-[80%] ${index % 2 === 1 ? "ml-auto" : ""}`}>
            {story.foto ? (
              <img
                src={story.foto.url}
                alt={story.judul}
                loading="lazy"
                className="mb-6 aspect-4/3 w-full object-cover"
              />
            ) : null}
            {story.waktu ? <p className="tpl-display text-[1.75rem] text-(--tpl-deep)">{story.waktu}</p> : null}
            <h3 className="mt-1 font-semibold">{story.judul}</h3>
            <p className="mt-2 whitespace-pre-line text-(--tpl-muted)">{story.cerita}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
