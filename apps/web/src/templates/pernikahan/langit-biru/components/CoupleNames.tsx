import { nameSizeClass } from "./format";

/** "Budi &" above "Ani", as large as the longest name allows. For the cover and the closing. */
export function CoupleNames({ groom, bride }: { groom: string; bride: string }) {
  return (
    <span className={`tpl-display block leading-[0.95] break-words ${nameSizeClass(groom, bride)}`}>
      <span className="block">
        {groom}
        {groom && bride ? <span className="text-[0.5em]"> &amp;</span> : null}
      </span>{" "}
      <span className="block">{bride}</span>
    </span>
  );
}
