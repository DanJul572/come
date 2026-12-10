import type { SectionProps } from "@/templates/_core";

export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section tpl-section--ink">
      {data.salam ? <p className="tpl-kicker mb-10">{data.salam}</p> : null}
      <blockquote className="relative">
        <span
          aria-hidden="true"
          className="tpl-display absolute -top-6 -left-1 text-8xl leading-none text-(--tpl-accent)"
        >
          “
        </span>
        <p className="tpl-display relative pt-8 text-[1.6rem] leading-snug whitespace-pre-line italic">
          {data.kutipan}
        </p>
        {data.sumberKutipan ? (
          <footer className="tpl-kicker mt-8">
            <span className="tpl-rule w-10" aria-hidden="true" />
            {data.sumberKutipan}
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
