/**
 * The title between two lines, and the small label UNDER it (the other templates put
 * the label above).
 */
export function SectionHeading({ title, label }: { title: string; label?: string }) {
  return (
    <header className="mb-10">
      <div className="flex items-center gap-4">
        <span className="tpl-rule min-w-6 flex-1" aria-hidden="true" />
        <h2 className="tpl-display text-[1.875rem] tracking-[0.06em] text-(--tpl-text) uppercase">{title}</h2>
        <span className="tpl-rule min-w-6 flex-1" aria-hidden="true" />
      </div>
      {label ? <p className="tpl-label mt-3">{label}</p> : null}
    </header>
  );
}
