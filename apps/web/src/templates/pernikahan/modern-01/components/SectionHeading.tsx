interface SectionHeadingProps {
  /** Small label next to the section number, e.g. "Waktu & Tempat". */
  label: string;
  title: string;
  /** "center" for the few sections that are not left-aligned (e.g. Countdown). */
  align?: "left" | "center";
}

/**
 * "01 ——— LABEL" and the title in large display type. The number comes from a CSS
 * counter (theme.css), so it follows the sections that are actually shown.
 */
export function SectionHeading({ label, title, align = "left" }: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <header className={`mb-10 ${centered ? "text-center" : ""}`}>
      <p className={`tpl-kicker ${centered ? "justify-center" : ""}`}>
        <span className="tpl-num" aria-hidden="true" />
        <span className="tpl-rule w-10" aria-hidden="true" />
        {label}
      </p>
      <h2 className="tpl-display mt-4 text-[2.75rem]">{title}</h2>
    </header>
  );
}
