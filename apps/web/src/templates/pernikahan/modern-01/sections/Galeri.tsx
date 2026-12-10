import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 5;

/**
 * Every fifth photo spans the whole width (portrait 4:5); the others sit two by two, the
 * right one pushed down a little, like a magazine spread.
 */
function frameClass(index: number): string {
  if (index % 5 === 0) return "col-span-2 aspect-4/5";
  return `aspect-3/4 ${index % 5 === 2 || index % 5 === 4 ? "translate-y-6" : ""}`;
}

export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  const photos = data.foto;
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (photos.length === 0 && ctx.mode === "public") return null;

  return (
    <section className="tpl-section tpl-section--surface pb-24">
      <SectionHeading label="Momen Bahagia" title="Galeri" />
      <div className="grid grid-cols-2 gap-3">
        {photos.length > 0
          ? photos.map((photo, index) => (
              <img
                key={photo.mediaId}
                src={photo.url}
                alt={`Foto ${index + 1}`}
                loading="lazy"
                className={`w-full object-cover ${frameClass(index)}`}
              />
            ))
          : Array.from({ length: PLACEHOLDER_FRAMES }, (_, index) => (
              <div
                key={index}
                className={`flex items-center justify-center border border-dashed border-(--tpl-ink)/30 text-sm text-(--tpl-muted) ${frameClass(index)}`}
              >
                Foto {index + 1}
              </div>
            ))}
      </div>
    </section>
  );
}
