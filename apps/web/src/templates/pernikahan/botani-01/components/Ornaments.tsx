/**
 * Botanical decorations of Botani 01, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables, so they follow a green section too.
 */

/** One leaf pointing up, from its stem at (0, 0); used to build the branches below. */
function Leaf({ x, y, rotate, scale = 1, fill }: { x: number; y: number; rotate: number; scale?: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0C-9-10-10-26 0-40 10-26 9-10 0 0z" fill={fill} />
      <path d="M0-2V-36" stroke="var(--tpl-paper)" strokeOpacity="0.35" strokeWidth="0.8" fill="none" />
    </g>
  );
}

/**
 * A curved branch with leaves in three greens, growing from the bottom-left corner of its
 * box. Mirror or rotate it with `className` for the other corners.
 */
export function Branch({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <path d="M2 198C30 150 70 104 150 60" fill="none" stroke="var(--tpl-moss)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M78 116C92 124 104 140 108 160" fill="none" stroke="var(--tpl-moss)" strokeWidth="1.2" strokeLinecap="round" />
      <Leaf x={22} y={168} rotate={-70} scale={0.9} fill="var(--tpl-forest)" />
      <Leaf x={32} y={154} rotate={10} scale={0.8} fill="var(--tpl-sage)" />
      <Leaf x={52} y={136} rotate={-62} scale={1} fill="var(--tpl-moss)" />
      <Leaf x={62} y={126} rotate={18} scale={0.85} fill="var(--tpl-forest)" />
      <Leaf x={92} y={128} rotate={130} scale={0.75} fill="var(--tpl-sage)" />
      <Leaf x={102} y={148} rotate={150} scale={0.6} fill="var(--tpl-moss)" />
      <Leaf x={90} y={98} rotate={-55} scale={0.9} fill="var(--tpl-sage)" />
      <Leaf x={104} y={88} rotate={26} scale={0.8} fill="var(--tpl-moss)" />
      <Leaf x={126} y={74} rotate={-48} scale={0.75} fill="var(--tpl-forest)" />
      <Leaf x={150} y={60} rotate={60} scale={0.7} fill="var(--tpl-sage)" />
    </svg>
  );
}

/** Small sprig between two thin lines, under a section title. */
export function Sprig({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 24" aria-hidden="true" className={`mx-auto block h-6 w-40 ${className}`}>
      <path d="M4 12h52M104 12h52" stroke="var(--tpl-line-strong)" strokeWidth="1" strokeLinecap="round" />
      <path d="M62 12h36" stroke="var(--tpl-moss)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M70 12c-2-6 1-10 6-11 1 5-1 9-6 11zM70 12c-2 6 1 10 6 11 1-5-1-9-6-11z" fill="var(--tpl-sage)" />
      <path d="M82 12c-2-6 1-10 6-11 1 5-1 9-6 11zM82 12c-2 6 1 10 6 11 1-5-1-9-6-11z" fill="var(--tpl-moss)" />
      <path d="M98 12c4-5 9-5 12 0-3 5-8 5-12 0z" fill="var(--tpl-leaf)" />
    </svg>
  );
}

/** A single leaf, e.g. a point on the love story line. */
export function LeafMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`block size-6 ${className}`}>
      <path d="M12 22C4 16 4 7 12 2c8 5 8 14 0 20z" fill="var(--tpl-moss)" />
      <path d="M12 20V5" stroke="var(--tpl-paper)" strokeOpacity="0.5" strokeWidth="1" />
    </svg>
  );
}
