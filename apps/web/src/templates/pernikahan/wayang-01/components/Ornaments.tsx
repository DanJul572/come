/**
 * Wayang kulit decorations of Lakon Asmara, drawn as inline SVG so the template needs no image
 * files. Colors come from the theme variables, so they follow a dark section too.
 */

/** Height-to-width outline of the gunungan, pointed at the top, on a stem at the bottom. */
const KAYON_OUTLINE =
  "M60 4C70 22 92 44 104 72C114 96 114 120 104 138C96 150 80 156 70 158V168L82 176H38L50 168V158C40 156 24 150 16 138C6 120 6 96 16 72C28 44 50 22 60 4Z";

/** One curling branch from the trunk at height y, to the left; mirrored for the right. */
function branch(y: number): string {
  return `M60 ${y}C52 ${y - 7} 41 ${y - 3} 40 ${y + 5}C39 ${y + 11} 46 ${y + 13} 49 ${y + 8}C51 ${y + 5} 48 ${y + 2} 46 ${y + 4}`;
}

const BRANCH_HEIGHTS = [44, 62, 80, 98, 116];

/**
 * The gunungan (kayon) that opens and closes a wayang performance: a carved, painted leaf
 * with the tree of life inside it and a gate at its foot, in maroon and prada gold.
 */
export function Kayon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 180" aria-hidden="true" className={`pointer-events-none block ${className}`}>
      <path d={KAYON_OUTLINE} fill="var(--tpl-maroon)" stroke="var(--tpl-gold)" strokeWidth="2" strokeLinejoin="round" />
      <path
        d={KAYON_OUTLINE}
        transform="translate(60 92) scale(0.84) translate(-60 -92)"
        fill="none"
        stroke="var(--tpl-gold)"
        strokeWidth="1"
        strokeDasharray="1.5 2.5"
        strokeLinecap="round"
      />
      <path d="M60 140V26" stroke="var(--tpl-gold)" strokeWidth="2.4" strokeLinecap="round" />
      <g fill="none" stroke="var(--tpl-gold)" strokeWidth="1.5" strokeLinecap="round">
        {BRANCH_HEIGHTS.map((y) => (
          <path key={y} d={branch(y)} />
        ))}
        <g transform="translate(120 0) scale(-1 1)">
          {BRANCH_HEIGHTS.map((y) => (
            <path key={y} d={branch(y + 9)} />
          ))}
        </g>
      </g>
      <g fill="var(--tpl-gold)">
        {BRANCH_HEIGHTS.map((y) => (
          <circle key={`l${y}`} cx="36" cy={y - 1} r="1.6" />
        ))}
        {BRANCH_HEIGHTS.map((y) => (
          <circle key={`r${y}`} cx="84" cy={y + 8} r="1.6" />
        ))}
      </g>
      <path d="M60 14C64 20 64 26 60 30 56 26 56 20 60 14Z" fill="var(--tpl-gold)" />
      <path d="M44 152H76V136L60 124 44 136Z" fill="var(--tpl-shadow)" stroke="var(--tpl-gold)" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M40 136H80L60 120Z" fill="var(--tpl-maroon)" stroke="var(--tpl-gold)" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="55.5" y="140" width="9" height="12" rx="4.5" fill="var(--tpl-gold)" />
    </svg>
  );
}

/** Small gunungan between two thin lines with a diamond at each end, under a section title. */
export function KayonDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 30" aria-hidden="true" className={`mx-auto block h-[1.875rem] w-40 ${className}`}>
      <path d="M12 17h52M96 17h52" stroke="var(--tpl-gold)" strokeWidth="1" />
      <path d="M8 17l4-3 4 3-4 3zM144 17l4-3 4 3-4 3z" fill="var(--tpl-gold)" />
      <g transform="translate(70.7 1) scale(0.155)">
        <path d={KAYON_OUTLINE} fill="var(--tpl-maroon)" stroke="var(--tpl-gold)" strokeWidth="9" strokeLinejoin="round" />
        <path d="M60 140V26" stroke="var(--tpl-gold)" strokeWidth="9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A small gunungan, e.g. a point on the love story or on top of a panel. */
export function KayonMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 180" aria-hidden="true" className={`block h-8 w-[1.375rem] ${className}`}>
      <path d={KAYON_OUTLINE} fill="var(--tpl-maroon)" stroke="var(--tpl-gold)" strokeWidth="7" strokeLinejoin="round" />
      <path d="M60 140V30" stroke="var(--tpl-gold)" strokeWidth="7" strokeLinecap="round" />
      <path d="M60 70C48 62 38 70 42 80M60 70C72 62 82 70 78 80M60 100C48 92 38 100 42 110M60 100C72 92 82 100 78 110" fill="none" stroke="var(--tpl-gold)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
