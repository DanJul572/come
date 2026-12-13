interface SectionHeadingProps {
  /** Small line under the title, e.g. "Waktu & Tempat". */
  label: string;
  title: string;
}

/**
 * Every section title is a bus stop: a "Halte 03" tag (numbered by a CSS counter, so a
 * disabled section leaves no gap), the title in tall capitals aligned left, and a label.
 */
export function SectionHeading({ label, title }: SectionHeadingProps) {
  return (
    <header className="tpl-heading">
      <p className="tpl-halte">
        <span className="tpl-halte-icon" aria-hidden="true">
          H
        </span>
        <span className="tpl-halte-number">Halte </span>
      </p>
      <h2 className="tpl-display tpl-heading-title">{title}</h2>
      <p className="tpl-label mt-2">{label}</p>
    </header>
  );
}
