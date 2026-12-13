import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 5;

/**
 * Edge to edge, like the windows of a tower: three columns, in blocks of five photos (a
 * large square, three small ones, a wide one) that fill exactly three rows. The grid
 * fills any gap of a last, shorter block by itself (dense flow).
 */
function tileClass(index: number): string {
  if (index % 5 === 0) return "col-span-2 row-span-2";
  if (index % 5 === 4) return "col-span-2";
  return "";
}

export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  const photos = data.foto;
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (photos.length === 0 && ctx.mode === "public") return null;

  return (
    <section className="tpl-section tpl-section--dark">
      <SectionHeading label="Momen bahagia" title="Galeri" />
      <div className="tpl-windows tpl-bleed">
        {photos.length > 0
          ? photos.map((photo, index) => (
              <img
                key={photo.mediaId}
                src={photo.url}
                alt={`Foto ${index + 1}`}
                loading="lazy"
                className={`size-full object-cover ${tileClass(index)}`}
              />
            ))
          : Array.from({ length: PLACEHOLDER_FRAMES }, (_, index) => (
              <div
                key={index}
                className={`tpl-placeholder flex items-center justify-center text-xs font-semibold tracking-[0.2em] uppercase ${tileClass(index)}`}
              >
                Foto {String(index + 1).padStart(2, "0")}
              </div>
            ))}
      </div>
    </section>
  );
}
