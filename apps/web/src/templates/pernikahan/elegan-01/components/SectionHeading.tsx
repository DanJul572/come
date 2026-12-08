import { Divider } from "./Ornaments";

/** Small upper-case label, the title in script, and the divider. */
export function SectionHeading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <header className="mb-10">
      {eyebrow ? <p className="tpl-eyebrow mb-2">{eyebrow}</p> : null}
      <h2 className="tpl-script text-5xl">{title}</h2>
      <Divider className="mt-4" />
    </header>
  );
}
