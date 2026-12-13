import type { SectionProps } from "@/templates/_core";
import { Ticker } from "../components/Ticker";

/** The bus's LED board running the greeting, then the quote set large, aligned left. */
export function Pembuka({ data }: SectionProps<"pernikahan", "pembuka">) {
  return (
    <section className="tpl-section tpl-section--trim pt-0">
      <Ticker
        className="tpl-bleed"
        items={[data.salam || "Selamat datang", "Halte berikutnya: hari bahagia kami", "Mohon doa restu"]}
      />
      <blockquote className="tpl-quote mt-16">
        <span className="tpl-quote-mark tpl-display" aria-hidden="true">
          “
        </span>
        <p className="text-[1.1875rem] leading-relaxed font-medium whitespace-pre-line">{data.kutipan}</p>
        {data.sumberKutipan ? (
          <footer className="mt-6">
            <p className="tpl-label">— {data.sumberKutipan}</p>
          </footer>
        ) : null}
      </blockquote>
    </section>
  );
}
