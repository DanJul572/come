import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 4;

/** Every third photo spans the whole width; the others sit two by two, tall. */
function frameClass(index: number): string {
  return index % 3 === 0 ? "col-span-2 aspect-3/2" : "aspect-4/5";
}

export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  const photos = data.foto;
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (photos.length === 0 && ctx.mode === "public") return null;

  return (
    <section className="tpl-section">
      <SectionHeading label="Momen Bahagia" title="Galeri" />
      <div className="grid grid-cols-2 gap-2.5">
        {photos.length > 0
          ? photos.map((photo, index) => (
              <img
                key={photo.mediaId}
                src={photo.url}
                alt={`Foto ${index + 1}`}
                loading="lazy"
                className={`tpl-rounded tpl-photo-tile w-full object-cover ${frameClass(index)}`}
              />
            ))
          : Array.from({ length: PLACEHOLDER_FRAMES }, (_, index) => (
              <div
                key={index}
                className={`tpl-placeholder tpl-rounded tpl-photo-tile flex items-center justify-center text-xs tracking-[0.2em] uppercase ${frameClass(index)}`}
              >
                Foto {String(index + 1).padStart(2, "0")}
              </div>
            ))}
      </div>
    </section>
  );
}
