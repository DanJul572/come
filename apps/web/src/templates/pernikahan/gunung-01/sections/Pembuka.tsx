import type { SectionProps } from "@/templates/_core";
import { SummitMark } from "../components/Ornaments";

export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section">
      {data.salam ? <p className="tpl-label mb-10">{data.salam}</p> : null}
      <blockquote className="tpl-card px-7 py-12">
        <SummitMark className="mx-auto mb-6" />
        <p className="tpl-display mx-auto max-w-sm text-[1.375rem] leading-relaxed whitespace-pre-line italic">
          {data.kutipan}
        </p>
        {data.sumberKutipan ? (
          <footer className="mt-8">
            <p className="tpl-label">{data.sumberKutipan}</p>
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
