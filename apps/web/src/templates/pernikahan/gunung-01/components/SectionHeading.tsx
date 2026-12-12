import { PeakDivider } from "./Ornaments";

interface SectionHeadingProps {
  /** Small spaced label above the title, e.g. "Titik Kumpul". */
  label: string;
  title: string;
}

/** Centred label, title in display type and two small peaks under it. */
export function SectionHeading({ label, title }: SectionHeadingProps) {
  return (
    <header className="mb-12">
      <p className="tpl-label">{label}</p>
      <h2 className="tpl-display tpl-title mt-3 text-[2.375rem]">{title}</h2>
      <PeakDivider className="mt-5" />
    </header>
  );
}
