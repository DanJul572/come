import type { SectionProps } from "@/templates/_core";
import { CityMark } from "../components/Ornaments";

export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section">
      {data.salam ? <p className="tpl-label mb-10">{data.salam}</p> : null}
      <blockquote className="tpl-card px-7 py-12">
        <CityMark className="mx-auto mb-6" />
        <p className="mx-auto max-w-sm text-[1.125rem] leading-relaxed whitespace-pre-line">{data.kutipan}</p>
        {data.sumberKutipan ? (
          <footer className="mt-8">
            <p className="tpl-label tpl-label--cyan">{data.sumberKutipan}</p>
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
