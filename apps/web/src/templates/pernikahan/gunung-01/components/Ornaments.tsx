/**
 * Mountain decorations of Menuju Puncak, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables, so they follow a night section too.
 */

/** A pine tree standing on (x, y), `scale` 1 being 30 units tall. */
function Pine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 -30L-6 -19H-3L-8 -10H-4L-10 0H10L4 -10H8L3 -19H6Z" fill="var(--tpl-pine)" />
      <rect x="-1.2" y="0" width="2.4" height="4" fill="var(--tpl-pine)" />
    </g>
  );
}

/**
 * Three ridges from far to near (mist, slate, pine) with snow on the high peaks, pine trees
 * in front and a rising sun behind. Full width at its natural height; position it with
 * `className`.
 */
export function MountainRange({ className = "", sun = true }: { className?: string; sun?: boolean }) {
  return (
    <svg
      viewBox="0 0 480 220"
      aria-hidden="true"
      className={`pointer-events-none block h-auto w-full ${className}`}
    >
      {sun ? <circle cx="300" cy="96" r="34" fill="var(--tpl-sun)" className="tpl-sun-rise" /> : null}
      <path
        d="M0 150L60 112L105 134L170 66L228 118L276 92L338 128L398 56L480 112V220H0Z"
        fill="var(--tpl-mist)"
      />
      <path d="M170 66L157 79L164 77L170 84L176 78L184 81ZM398 56L384 70L392 68L398 75L405 69L413 72Z" fill="var(--tpl-paper)" />
      <path
        d="M0 176L48 150L94 166L148 118L204 160L250 134L300 166L358 108L420 152L480 134V220H0Z"
        fill="var(--tpl-slate)"
      />
      <path d="M148 118L137 129L144 127L149 133L154 127L161 130ZM358 108L346 120L353 118L358 124L364 118L371 121Z" fill="var(--tpl-paper)" fillOpacity="0.85" />
      <path d="M0 200Q60 180 120 190T240 186T360 193T480 182V220H0Z" fill="var(--tpl-pine)" />
      <Pine x={34} y={194} scale={0.9} />
      <Pine x={48} y={192} scale={1.25} />
      <Pine x={64} y={194} scale={0.8} />
      <Pine x={392} y={192} scale={1.1} />
      <Pine x={410} y={190} scale={1.4} />
      <Pine x={430} y={189} scale={0.95} />
    </svg>
  );
}

/** One closed, wobbly ring of a topographic map around (cx, cy). */
function contourPath(cx: number, cy: number, r: number, seed: number): string {
  const steps = 36;
  const points = Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    const k = r * (1 + 0.13 * Math.sin(3 * t + seed) + 0.06 * Math.sin(5 * t + seed * 2));
    return [cx + Math.cos(t) * k, cy + Math.sin(t) * k * 0.78] as const;
  });
  // Quadratic curves through the midpoints, for a smooth closed line.
  const point = (i: number) => points[(i + steps) % steps]!;
  const mid = (a: readonly [number, number], b: readonly [number, number]) =>
    `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${mid(point(-1), point(0))}`;
  points.forEach((p, i) => {
    d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, point(i + 1))}`;
  });
  return `${d}Z`;
}

const CONTOURS = [24, 46, 70, 96, 124, 154, 186].map((r, i) => contourPath(380, 150, r, 0.6 + i * 0.25));
const CONTOURS_LOW = [30, 58, 88, 120].map((r, i) => contourPath(70, 560, r, 2 + i * 0.3));

/** Faint contour lines of a topographic map, behind the cover. */
export function Contours({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
    >
      <g fill="none" stroke="var(--tpl-slate)" strokeWidth="1" strokeOpacity="0.22">
        {[...CONTOURS, ...CONTOURS_LOW].map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** Stars scattered over a night section; a few of them twinkle. */
const STARS: [number, number, number][] = [
  [24, 30, 1.2], [70, 64, 0.8], [110, 22, 1], [150, 90, 0.7], [196, 40, 1.4], [240, 76, 0.8],
  [286, 18, 1], [330, 58, 1.2], [372, 30, 0.7], [420, 80, 1], [456, 26, 1.3], [44, 120, 0.9],
  [98, 150, 1.1], [180, 136, 0.7], [262, 128, 1], [318, 160, 0.8], [400, 140, 1.2], [462, 170, 0.7],
];

export function Stars({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 200"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 h-56 w-full ${className}`}
    >
      {STARS.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="var(--tpl-paper)" className={i % 4 === 0 ? "tpl-twinkle" : undefined} />
      ))}
    </svg>
  );
}

/** Two small peaks between two thin lines, under a section title. */
export function PeakDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 24" aria-hidden="true" className={`tpl-peak-icon mx-auto block h-6 w-40 ${className}`}>
      <path d="M4 18h50M106 18h50" stroke="var(--tpl-line-strong)" strokeWidth="1" strokeLinecap="round" />
      <path d="M58 20L72 4L80 13L86 8L102 20Z" fill="var(--tpl-slate)" />
      <path d="M72 4L68.5 8L71 7.4L73 9.4L75 7.6Z" fill="var(--tpl-paper)" />
      <circle cx="92" cy="5" r="2.6" fill="var(--tpl-sun)" />
    </svg>
  );
}

/** A small peak with a flag on its summit, e.g. a point on the love story trail. */
export function SummitMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`tpl-peak-icon block size-7 ${className}`}>
      <path d="M1.5 22L9 9.5L13 15L16 11L22.5 22Z" fill="var(--tpl-pine)" />
      <path d="M9 9.5L7 13L9 12.2L10.8 13.4Z" fill="var(--tpl-paper)" />
      <path d="M16 11V3.5" stroke="var(--tpl-text)" strokeWidth="1" strokeLinecap="round" />
      <path d="M16 3.5L20.5 5.2L16 7Z" fill="var(--tpl-sun)" />
    </svg>
  );
}
