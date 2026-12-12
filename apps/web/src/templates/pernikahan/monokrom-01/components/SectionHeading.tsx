interface SectionHeadingProps {
  /** Small spaced label above the title, e.g. "Waktu & Tempat". */
  label: string;
  title: string;
}

/** Centred label, title in display type and a short hairline under it. */
export function SectionHeading({ label, title }: SectionHeadingProps) {
  return (
    <header className="mb-12">
      <p className="tpl-label">{label}</p>
      <h2 className="tpl-display mt-4 text-[2.25rem]">{title}</h2>
      <span className="tpl-hairline mt-6" aria-hidden="true" />
    </header>
  );
}
