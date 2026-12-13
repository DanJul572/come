/**
 * Jakarta decorations of Senja Jakarta, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables. No ids are used, so the skyline can appear
 * several times on one page.
 */

/** Height of the skyline's drawing; everything stands on its bottom edge. */
const GROUND = 150;

type Roof = "flat" | "spire" | "step";

interface Building {
  x: number;
  w: number;
  h: number;
  roof: Roof;
}

/**
 * The front row stays clear of the middle, where Monas stands in its open square; the
 * paler towers of Sudirman rise behind it.
 */
const FRONT: Building[] = [
  { x: 0, w: 26, h: 60, roof: "flat" },
  { x: 24, w: 20, h: 86, roof: "step" },
  { x: 42, w: 30, h: 66, roof: "flat" },
  { x: 70, w: 18, h: 104, roof: "spire" },
  { x: 86, w: 32, h: 74, roof: "flat" },
  { x: 116, w: 18, h: 52, roof: "flat" },
  { x: 212, w: 22, h: 60, roof: "flat" },
  { x: 232, w: 28, h: 98, roof: "step" },
  { x: 258, w: 18, h: 78, roof: "flat" },
  { x: 274, w: 32, h: 112, roof: "spire" },
  { x: 304, w: 24, h: 70, roof: "flat" },
  { x: 326, w: 34, h: 88, roof: "step" },
];

const BACK: Building[] = [
  { x: 8, w: 28, h: 98, roof: "flat" },
  { x: 52, w: 26, h: 122, roof: "spire" },
  { x: 98, w: 30, h: 132, roof: "flat" },
  { x: 128, w: 24, h: 96, roof: "step" },
  { x: 200, w: 28, h: 118, roof: "flat" },
  { x: 236, w: 26, h: 138, roof: "spire" },
  { x: 288, w: 30, h: 116, roof: "flat" },
  { x: 330, w: 26, h: 102, roof: "step" },
];

/** The extra shape on top of a roof: a pointed crown with a mast, or two setbacks. */
function RoofShape({ x, w, h, roof }: Building) {
  const top = GROUND - h;
  if (roof === "spire") {
    const mid = x + w / 2;
    return (
      <>
        <polygon points={`${x + 2},${top} ${x + w - 2},${top} ${mid},${top - 16}`} />
        <rect x={mid - 0.75} y={top - 26} width={1.5} height={12} />
      </>
    );
  }
  if (roof === "step") {
    return (
      <>
        <rect x={x + 3} y={top - 6} width={w - 6} height={6} />
        <rect x={x + 7} y={top - 11} width={w - 14} height={5} />
      </>
    );
  }
  return null;
}

/** Lit windows of building `index` in the evening: a fixed pattern, so server and browser agree. */
function litWindows(index: number, { x, w, h }: Building): { x: number; y: number }[] {
  const cols = Math.max(1, Math.floor((w - 6) / 6));
  const rows = Math.max(1, Math.floor((h - 12) / 9));
  const left = x + (w - (cols * 6 - 3)) / 2;
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((index * 7 + r * 5 + c * 3) % 7 >= 2) continue;
      out.push({ x: left + c * 6, y: GROUND - h + 8 + r * 9 });
    }
  }
  return out;
}

/** The National Monument: the wide square base, the cup, the slim obelisk and the golden flame. */
function Monas() {
  return (
    <g>
      <g fill="var(--tpl-skyline)">
        <polygon points={`134,${GROUND} 206,${GROUND} 202,${GROUND - 9} 138,${GROUND - 9}`} />
        <polygon points={`146,${GROUND - 9} 194,${GROUND - 9} 185,${GROUND - 22} 155,${GROUND - 22}`} />
        <polygon points={`164,${GROUND - 22} 176,${GROUND - 22} 172.5,40 167.5,40`} />
        <rect x={165.5} y={34} width={9} height={6} />
        {/* Trees around the square. */}
        <circle cx={128} cy={GROUND - 4} r={8} />
        <circle cx={140} cy={GROUND - 2} r={6} />
        <circle cx={200} cy={GROUND - 2} r={6} />
        <circle cx={212} cy={GROUND - 4} r={8} />
      </g>
      <path
        className="tpl-flame"
        fill="var(--tpl-flame)"
        d="M170 12 C 177 20, 177 28, 172.5 34 L 167.5 34 C 163 28, 164 21, 170 12 Z"
      />
    </g>
  );
}

interface JakartaSkylineProps {
  className?: string;
  /** "slice": when the box is lower than the drawing, crop the sky above the towers. */
  fit?: "meet" | "slice";
  /** Draw the setting sun behind Monas. */
  sun?: boolean;
}

/**
 * Jakarta at dusk: Monas in the middle, in front of the setting sun when it is drawn, the
 * pale towers of Sudirman behind it and a darker front row with a few lit windows.
 */
export function JakartaSkyline({ className = "", fit = "meet", sun = false }: JakartaSkylineProps) {
  return (
    <svg
      viewBox={`0 0 360 ${GROUND}`}
      preserveAspectRatio={`xMidYMax ${fit}`}
      aria-hidden="true"
      className={`pointer-events-none block ${className}`}
    >
      {sun ? <circle className="tpl-sun" cx={170} cy={GROUND - 70} r={32} fill="var(--tpl-sun)" /> : null}
      <g fill="var(--tpl-skyline-far)">
        {BACK.map((building) => (
          <g key={building.x}>
            <rect x={building.x} y={GROUND - building.h} width={building.w} height={building.h} />
            <RoofShape {...building} />
          </g>
        ))}
      </g>
      <Monas />
      <g fill="var(--tpl-skyline)">
        {FRONT.map((building) => (
          <g key={building.x}>
            <rect x={building.x} y={GROUND - building.h} width={building.w} height={building.h} />
            <RoofShape {...building} />
          </g>
        ))}
      </g>
      <g fill="var(--tpl-window)">
        {FRONT.flatMap((building, index) =>
          litWindows(index, building).map((window) => (
            <rect key={`${building.x}-${window.x}-${window.y}`} x={window.x} y={window.y} width={3} height={4} />
          )),
        )}
      </g>
    </svg>
  );
}

/** A diamond kite with a tail, the way children fly them over the city at dusk. */
export function Kite({ className = "", color }: { className?: string; color: string }) {
  return (
    <svg viewBox="0 0 40 70" aria-hidden="true" className={`pointer-events-none block ${className}`}>
      <polygon points="20,2 36,20 20,40 4,20" fill={color} />
      <path d="M20 2 V40 M4 20 H36" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.2" />
      <path d="M20 40 C 14 48, 26 54, 18 62 C 14 66, 18 69, 20 70" fill="none" stroke={color} strokeWidth="1.4" />
      <path d="M17 50 l-4 2 l4 2 Z M21 58 l4 2 l-4 2 Z" fill={color} />
    </svg>
  );
}
