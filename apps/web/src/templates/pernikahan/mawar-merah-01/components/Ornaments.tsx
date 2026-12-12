/**
 * Rose decorations of Mawar Merah 01, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables, so they follow a wine section too.
 */

/** An open rose seen from above, centred on (x, y): two rings of petals and a curled heart. */
function RoseHead({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <path
          key={`o${angle}`}
          d="M0 -2C-12 -6 -15 -20 -6 -25 -2 -27 2 -27 6 -25 15 -20 12 -6 0 -2z"
          transform={`rotate(${angle})`}
          fill="var(--tpl-petal)"
          stroke="var(--tpl-wine)"
          strokeOpacity="0.35"
          strokeWidth="0.8"
        />
      ))}
      {[36, 108, 180, 252, 324].map((angle) => (
        <path
          key={`m${angle}`}
          d="M0 -1C-8 -4 -10 -13 -4 -17 0 -18.5 4 -17 4 -17 10 -13 8 -4 0 -1z"
          transform={`rotate(${angle})`}
          fill="var(--tpl-rose)"
          stroke="var(--tpl-wine)"
          strokeOpacity="0.4"
          strokeWidth="0.8"
        />
      ))}
      <circle r="7.5" fill="var(--tpl-wine)" />
      <path
        d="M1 -1C1 -3 -2 -3 -2.5 -0.5S0 4 3 3 6.5 -2 4 -4.5 -3.5 -7 -5.5 -3 -5 5 0 6.5"
        fill="none"
        stroke="var(--tpl-petal)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </g>
  );
}

/** A closed bud on top of its stem end at (x, y), tilted by `rotate`. */
function Bud({ x, y, rotate = 0, scale = 1 }: { x: number; y: number; rotate?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0C-7 -4 -8 -14 0 -22 8 -14 7 -4 0 0z" fill="var(--tpl-rose)" />
      <path d="M0 -2C-3 -8 -2 -15 2 -20 5 -13 4 -6 0 -2z" fill="var(--tpl-wine)" fillOpacity="0.45" />
      <path d="M0 1C-6 -1 -9 -6 -9 -11 -4 -8 -2 -5 0 1zM0 1C6 -1 9 -6 9 -11 4 -8 2 -5 0 1z" fill="var(--tpl-leaf)" />
    </g>
  );
}

/** One rose leaf pointing up from its base at (x, y). */
function Leaf({ x, y, rotate, scale = 1 }: { x: number; y: number; rotate: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0C-8 -6 -9 -18 0 -28 9 -18 8 -6 0 0z" fill="var(--tpl-leaf)" />
      <path d="M0 -2V-25" stroke="var(--tpl-paper)" strokeOpacity="0.35" strokeWidth="0.7" fill="none" />
    </g>
  );
}

/**
 * A spray of two roses, a bud and leaves, growing from the bottom-left corner of its box.
 * Mirror or rotate it with `className` for the other corners.
 */
export function RoseSpray({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <path d="M2 198C34 158 70 120 112 88" fill="none" stroke="var(--tpl-leaf)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M56 136C52 116 54 100 60 86" fill="none" stroke="var(--tpl-leaf)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M96 100C124 88 146 70 162 46" fill="none" stroke="var(--tpl-leaf)" strokeWidth="1.3" strokeLinecap="round" />
      <Leaf x={22} y={172} rotate={-60} scale={0.9} />
      <Leaf x={34} y={160} rotate={30} scale={0.8} />
      <Leaf x={58} y={112} rotate={-40} scale={0.7} />
      <Leaf x={80} y={112} rotate={60} scale={0.85} />
      <Leaf x={128} y={82} rotate={-20} scale={0.7} />
      <Leaf x={140} y={74} rotate={80} scale={0.65} />
      <Bud x={162} y={46} rotate={38} scale={0.9} />
      <RoseHead x={60} y={80} scale={0.85} />
      <RoseHead x={116} y={88} scale={1.15} />
    </svg>
  );
}

/** Small rose between two thin lines, under a section title. */
export function RoseDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 28" aria-hidden="true" className={`mx-auto block h-7 w-40 ${className}`}>
      <path d="M4 14h50M106 14h50" stroke="var(--tpl-gold)" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M54 14c6-5 12-5 14 0-2 5-8 5-14 0zM106 14c-6-5-12-5-14 0 2 5 8 5 14 0z" fill="var(--tpl-leaf)" />
      <RoseHead x={80} y={14} scale={0.42} />
    </svg>
  );
}

/** A single small rose, e.g. a point on the love story line. */
export function RoseMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-14 -14 28 28" aria-hidden="true" className={`block size-7 ${className}`}>
      <RoseHead x={0} y={0} scale={0.5} />
    </svg>
  );
}

/** Petals drifting down over the cover; each one gets its own place, size and timing in CSS. */
export function FallingPetals() {
  return (
    <div aria-hidden="true" className="tpl-petals pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 7 }, (_, index) => (
        <svg key={index} viewBox="0 0 20 24" className="tpl-petal-fall">
          <path d="M10 23C2 18 0 9 4 3 7 0 13 0 16 3 20 9 18 18 10 23z" fill="var(--tpl-petal)" fillOpacity="0.85" />
        </svg>
      ))}
    </div>
  );
}
