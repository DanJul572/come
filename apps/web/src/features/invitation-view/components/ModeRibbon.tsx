const LABELS = { demo: "DEMO", preview: "PREVIEW" } as const;

/**
 * Small "DEMO" / "PREVIEW" tag at the top of the screen (fitur 07 §4), so nobody takes
 * the page for a real invitation. Outside the template, so it looks the same everywhere.
 */
export function ModeRibbon({ mode }: { mode: keyof typeof LABELS }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center">
      <span className="rounded-b-md bg-black/75 px-3 py-0.5 text-[0.6875rem] font-semibold tracking-[0.2em] text-white">
        {LABELS[mode]}
      </span>
    </div>
  );
}
