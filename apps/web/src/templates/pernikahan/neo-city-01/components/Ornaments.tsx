/**
 * Neon city decorations of Neo City 01, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables. No gradient ids are used, so the skyline can
 * appear several times on one page without clashing ids.
 */

/** Height of the skyline's drawing; buildings stand on its bottom edge. */
const GROUND = 150;

/** [x, width, height] of each building, front row and the paler row behind it. */
const FRONT: [number, number, number][] = [
  [0, 34, 64],
  [30, 26, 96],
  [54, 40, 58],
  [90, 22, 116],
  [110, 42, 80],
  [148, 30, 128],
  [176, 38, 88],
  [212, 26, 108],
  [236, 44, 66],
  [278, 24, 100],
  [300, 34, 76],
  [332, 28, 54],
];

const BACK: [number, number, number][] = [
  [12, 30, 92],
  [64, 28, 110],
  [124, 26, 140],
  [190, 34, 124],
  [252, 30, 118],
  [312, 32, 98],
];

/** The tallest front building, which carries the antenna with the blinking light. */
const TOWER = FRONT[5]!;

interface Window {
  x: number;
  y: number;
  magenta: boolean;
}

/** The lit windows of building `index`: a fixed pattern, so server and browser agree. */
function litWindows(index: number, [x, w, h]: [number, number, number]): Window[] {
  const cols = Math.max(1, Math.floor((w - 6) / 7));
  const rows = Math.max(1, Math.floor((h - 14) / 10));
  const left = x + (w - (cols * 7 - 4)) / 2;
  const out: Window[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((index * 5 + r * 3 + c * 7) % 5 >= 2) continue;
      out.push({ x: left + c * 7, y: GROUND - h + 10 + r * 10, magenta: (index + r + c) % 4 === 0 });
    }
  }
  return out;
}

/**
 * A city skyline at night: a pale row of towers behind, a darker front row with lit windows
 * in cyan and magenta, a neon line along each roof and a blinking light on the tallest tower.
 */
interface CitySkylineProps {
  className?: string;
  /** "slice": when the box is lower than the drawing, crop the sky above the towers. */
  fit?: "meet" | "slice";
}

export function CitySkyline({ className = "", fit = "meet" }: CitySkylineProps) {
  return (
    <svg
      viewBox={`0 0 360 ${GROUND}`}
      preserveAspectRatio={`xMidYMax ${fit}`}
      aria-hidden="true"
      className={`pointer-events-none block ${className}`}
    >
      <g fill="var(--tpl-building-far)">
        {BACK.map(([x, w, h]) => (
          <rect key={x} x={x} y={GROUND - h} width={w} height={h} />
        ))}
      </g>
      <line
        x1={TOWER[0] + TOWER[1] / 2}
        x2={TOWER[0] + TOWER[1] / 2}
        y1={GROUND - TOWER[2]}
        y2={GROUND - TOWER[2] - 16}
        stroke="var(--tpl-muted)"
        strokeWidth="1.2"
      />
      <circle
        className="tpl-beacon"
        cx={TOWER[0] + TOWER[1] / 2}
        cy={GROUND - TOWER[2] - 17}
        r="2"
        fill="var(--tpl-magenta)"
      />
      {FRONT.map((building, index) => {
        const [x, w, h] = building;
        return (
          <g key={x}>
            <rect x={x} y={GROUND - h} width={w} height={h} fill="var(--tpl-building)" />
            <rect
              x={x}
              y={GROUND - h}
              width={w}
              height="1.4"
              fill={index % 2 === 0 ? "var(--tpl-cyan)" : "var(--tpl-magenta)"}
              opacity="0.85"
            />
            {litWindows(index, building).map((win) => (
              <rect
                key={`${win.x}-${win.y}`}
                x={win.x}
                y={win.y}
                width="3"
                height="4"
                fill={win.magenta ? "var(--tpl-magenta)" : "var(--tpl-cyan)"}
                opacity="0.7"
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** A magenta line and a cyan line meeting at a small ring, under a section title. */
export function NeonDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 16" aria-hidden="true" className={`tpl-glow mx-auto block h-4 w-40 ${className}`}>
      <path d="M10 8h56" stroke="var(--tpl-magenta)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M94 8h56" stroke="var(--tpl-cyan)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M72 8h4M84 8h4" stroke="var(--tpl-muted)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="80" cy="8" r="3.5" fill="none" stroke="var(--tpl-text)" strokeWidth="1.5" />
    </svg>
  );
}

/** Three small towers in neon outline, e.g. on top of a panel. */
export function CityMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" aria-hidden="true" className={`tpl-glow block h-8 w-10 ${className}`}>
      <g fill="none" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M4 30V16h9v14" stroke="var(--tpl-cyan)" />
        <path d="M15 30V5h10v25" stroke="var(--tpl-magenta)" />
        <path d="M20 5V1" stroke="var(--tpl-magenta)" strokeLinecap="round" />
        <path d="M27 30V12h9v18" stroke="var(--tpl-cyan)" />
        <path d="M1 30h38" stroke="var(--tpl-text)" strokeLinecap="round" />
      </g>
      <g fill="var(--tpl-text)">
        <rect x="18" y="10" width="1.6" height="2" />
        <rect x="21" y="10" width="1.6" height="2" />
        <rect x="18" y="15" width="1.6" height="2" />
        <rect x="21" y="20" width="1.6" height="2" />
        <rect x="7.5" y="20" width="1.6" height="2" />
        <rect x="30.5" y="17" width="1.6" height="2" />
      </g>
    </svg>
  );
}
