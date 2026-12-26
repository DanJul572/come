import type { Image } from "@come/shared";
import type { SectionProps } from "@/templates/_core";

/** Number of empty frames shown in demo/preview while no photo was uploaded yet. */
const PLACEHOLDER_FRAMES = 5;

/** After the first photo: one wide photo, then two side by side, and again. A lone last photo is wide. */
function frameClass(index: number, count: number): string {
  const position = index % 3;
  const alone = position === 1 && index === count - 1;
  return position === 0 || alone ? "col-span-2 aspect-3/2" : "aspect-4/5";
}

function Frame({ photo, number, className }: { photo: Image | null; number: number; className: string }) {
  if (photo) {
    return <img src={photo.url} alt={`Foto ${number}`} loading="lazy" className={`w-full object-cover ${className}`} />;
  }
  return (
    <div className={`tpl-no-photo flex w-full items-start p-3 text-sm ${className}`}>
      <span>Foto {number}</span>
    </div>
  );
}

/** The title runs down the left side of the first photo; the other photos fill the full width. */
export function Galeri({ data, ctx }: SectionProps<"pernikahan", "galeri">) {
  // An active invitation always has at least one photo (category rule); only demo and
  // preview can reach here empty, and there the frames show where photos will go.
  if (data.foto.length === 0 && ctx.mode === "public") return null;

  const photos: (Image | null)[] = data.foto.length > 0 ? data.foto : Array<null>(PLACEHOLDER_FRAMES).fill(null);
  const [first, ...rest] = photos;

  return (
    <section className="tpl-section px-0">
      <div className="flex justify-end gap-3">
        <h2 className="tpl-display tpl-vertical rotate-180 text-right text-[3.5rem] leading-none">Galeri</h2>
        <Frame photo={first ?? null} number={1} className="aspect-3/4 max-w-[78%]" />
      </div>
      {rest.length > 0 ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {rest.map((photo, index) => (
            <Frame
              key={photo?.mediaId ?? index}
              photo={photo}
              number={index + 2}
              className={frameClass(index, rest.length)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
