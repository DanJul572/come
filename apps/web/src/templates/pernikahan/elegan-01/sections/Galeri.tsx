import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 4;

export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  const photos = data.foto;
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (photos.length === 0 && ctx.mode === "public") return null;

  return (
    <section className="tpl-section tpl-section--tinted">
      <SectionHeading eyebrow="Momen Bahagia" title="Galeri" />
      <div className="grid grid-cols-2 gap-3">
        {photos.length > 0
          ? photos.map((photo, index) => (
              <img
                key={photo.mediaId}
                src={photo.url}
                alt={`Foto ${index + 1}`}
                loading="lazy"
                className={`w-full rounded-xl object-cover ${index % 3 === 0 ? "col-span-2 aspect-video" : "aspect-square"}`}
              />
            ))
          : Array.from({ length: PLACEHOLDER_FRAMES }, (_, index) => (
              <div
                key={index}
                className={`flex items-center justify-center rounded-xl border border-dashed border-(--tpl-gold-soft) text-sm text-(--tpl-muted) ${
                  index % 3 === 0 ? "col-span-2 aspect-video" : "aspect-square"
                }`}
              >
                Foto {index + 1}
              </div>
            ))}
      </div>
    </section>
  );
}
