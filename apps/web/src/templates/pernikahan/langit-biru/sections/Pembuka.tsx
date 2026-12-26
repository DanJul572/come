import type { SectionProps } from "@/templates/_core";

/** Greeting at the right, the quote indented, its source at the end of a line from the left edge. */
export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section tpl-section--haze">
      {data.salam ? <p className="ml-auto max-w-52 text-right text-(--tpl-muted)">{data.salam}</p> : null}
      <blockquote className="mt-14">
        <p className="tpl-display pl-8 text-[1.625rem] leading-[1.4] tracking-normal whitespace-pre-line">{data.kutipan}</p>
        {data.sumberKutipan ? (
          <footer className="mt-10 -ml-7 flex items-center gap-4">
            <span className="h-px w-15 shrink-0 bg-(--tpl-deep)" aria-hidden="true" />
            <p className="tpl-label">{data.sumberKutipan}</p>
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
