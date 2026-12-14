import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 6;

/**
 * Three columns; every sixth photo, starting with the first, is twice as large, on the
 * left and then on the right (grid-flow-dense fills the gap beside it).
 */
function tileClass(index: number): string {
  if (index % 12 === 0) return "col-span-2 row-span-2";
  if (index % 12 === 6) return "col-span-2 col-start-2 row-span-2";
  return "";
}

export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  const photos = data.foto;
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (photos.length === 0 && ctx.mode === "public") return null;

  return (
    <section className="tpl-section">
      <SectionHeading title="Galeri" label="Momen Berharga" />
      <div className="grid grid-flow-row-dense grid-cols-3 gap-1.5">
        {photos.length > 0
          ? photos.map((photo, index) => (
              <img
                key={photo.mediaId}
                src={photo.url}
                alt={`Foto ${index + 1}`}
                loading="lazy"
                className={`aspect-square w-full object-cover ${tileClass(index)}`}
              />
            ))
          : Array.from({ length: PLACEHOLDER_FRAMES }, (_, index) => (
              <div
                key={index}
                className={`flex aspect-square items-center justify-center border border-dashed border-(--tpl-rose)/50 bg-(--tpl-white) text-sm text-(--tpl-muted) ${tileClass(index)}`}
              >
                Foto {index + 1}
              </div>
            ))}
      </div>
    </section>
  );
}
