import { NeonDivider } from "./Ornaments";

interface SectionHeadingProps {
  /** Small spaced label above the title, e.g. "Waktu & Tempat". */
  label: string;
  title: string;
}

/** Centred label, title in display type with a neon glow and a magenta-to-cyan line under it. */
export function SectionHeading({ label, title }: SectionHeadingProps) {
  return (
    <header className="mb-12">
      <p className="tpl-label">{label}</p>
      <h2 className="tpl-display tpl-title mt-3 text-[1.875rem]">{title}</h2>
      <NeonDivider className="mt-5" />
    </header>
  );
}
