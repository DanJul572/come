/** Small decorations of Sutra Merona: lines and a diamond, nothing floral. */

/** Thin line, a small diamond, thin line. */
export function DiamondRule({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="tpl-rule w-14" />
      <span className="size-1.5 rotate-45 bg-(--tpl-rose)" />
      <span className="tpl-rule w-14" />
    </div>
  );
}

/** Initials of the couple in a double circle (the ring color is the text color). */
export function Monogram({
  groom,
  bride,
  className = "",
}: {
  groom: string;
  bride: string;
  className?: string;
}) {
  const first = groom.charAt(0);
  const second = bride.charAt(0);
  if (!first && !second) return null;
  return (
    <div aria-hidden="true" className={`tpl-monogram tpl-display ${className}`}>
      <span className="text-2xl">{first}</span>
      {first && second ? <span className="text-sm italic opacity-80">&amp;</span> : null}
      <span className="text-2xl">{second}</span>
    </div>
  );
}
