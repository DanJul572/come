import type { SectionProps } from "@/templates/_core";
import { JakartaSkyline } from "../components/Ornaments";

/** Dusk over the city again, and a last street sign: "Terima Kasih". */
export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-dusk tpl-penutup relative overflow-hidden">
      <div className="relative px-7 pt-24">
        <p className="max-w-sm text-[1.0625rem] font-medium whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-5 font-semibold">{data.salamPenutup}</p> : null}

        {data.yangMengundang ? <p className="tpl-label mt-12 whitespace-pre-line">{data.yangMengundang}</p> : null}
        {groom || bride ? (
          <p className="tpl-display mt-2 text-[3rem] leading-[0.95] font-extrabold uppercase break-words">
            {groom}
            {groom && bride ? <span className="text-(--tpl-yellow)"> &amp; </span> : null}
            {bride}
          </p>
        ) : null}

        <div className="tpl-signpost mt-14">
          <p className="tpl-street-sign tpl-display text-[1.75rem] font-bold uppercase">Terima Kasih</p>
          <span className="tpl-pole tpl-pole--short" aria-hidden="true" />
        </div>
      </div>
      <JakartaSkyline sun className="relative h-auto w-full" />
      <div className="tpl-road h-16" aria-hidden="true" />
    </section>
  );
}
