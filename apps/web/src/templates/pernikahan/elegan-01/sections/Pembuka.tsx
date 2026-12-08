import type { SectionProps } from "@/templates/_core";
import { Divider } from "../components/Ornaments";

export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section">
      {data.salam ? <p className="mb-8 text-lg italic">{data.salam}</p> : null}
      <Divider />
      <blockquote className="mt-8">
        <p className="leading-relaxed whitespace-pre-line text-(--tpl-muted) italic">“{data.kutipan}”</p>
        {data.sumberKutipan ? (
          <footer className="mt-4 text-sm font-semibold tracking-widest text-(--tpl-gold) uppercase">
            {data.sumberKutipan}
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
