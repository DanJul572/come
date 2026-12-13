/** Decorations of Gading Kencana, drawn as inline SVG so the template needs no image files. */

/** Thin gold line with a small leaf motif, between blocks of a section. */
export function Divider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 24" aria-hidden="true" className={`mx-auto h-6 w-48 text-(--tpl-gold) ${className}`}>
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M8 12h84M148 12h84" />
        <path d="M120 3c-6 4-6 14 0 18 6-4 6-14 0-18z" />
        <path d="M108 12c-5-5-11-5-15 0 4 5 10 5 15 0zM132 12c5-5 11-5 15 0-4 5-10 5-15 0z" />
      </g>
      <circle cx="120" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** Leafy flourish for a corner. Rotate it with `className` for the other corners. */
export function CornerFlourish({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`pointer-events-none absolute size-28 text-(--tpl-gold) opacity-70 ${className}`}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        <path d="M4 116C10 60 50 18 116 4" />
        <path d="M22 76c-10-8-12-20-6-30 9 6 12 18 6 30z" />
        <path d="M40 50c-6-11-3-23 6-30 6 9 4 22-6 30z" />
        <path d="M66 30c-3-12 3-23 14-27 3 11-3 22-14 27z" />
        <path d="M30 88c11-5 23-2 29 7-10 6-22 3-29-7z" />
        <path d="M54 60c11-3 22 2 26 12-11 3-22-1-26-12z" />
        <path d="M82 38c11-1 20 6 22 17-11 1-20-6-22-17z" />
      </g>
      <circle cx="116" cy="4" r="2" fill="currentColor" />
    </svg>
  );
}
