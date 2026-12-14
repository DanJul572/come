import type { SectionProps } from "@/templates/_core";

/** The greeting on top, then the quote under a large opening quotation mark. */
export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section">
      {data.salam ? <p className="tpl-label mb-10">{data.salam}</p> : null}
      <blockquote className="relative mx-auto max-w-sm">
        <span aria-hidden="true" className="tpl-display block h-14 text-[5.5rem] leading-none text-(--tpl-pink)">
          “
        </span>
        <p className="text-lg leading-relaxed whitespace-pre-line italic">{data.kutipan}</p>
        {data.sumberKutipan ? (
          <footer className="mt-6 flex items-center justify-center gap-3 text-sm tracking-[0.15em] text-(--tpl-rose) uppercase">
            <span className="tpl-rule w-8" aria-hidden="true" />
            {data.sumberKutipan}
            <span className="tpl-rule w-8" aria-hidden="true" />
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
