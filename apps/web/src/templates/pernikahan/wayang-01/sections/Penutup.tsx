import type { SectionProps } from "@/templates/_core";
import { Kayon, KayonDivider } from "../components/Ornaments";

/** Like the end of a performance, the gunungan is planted in the middle again (tancep kayon). */
export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-dark tpl-section--dark overflow-hidden pt-24 pb-36">
      <div aria-hidden="true" className="tpl-tumpal absolute inset-x-0 top-0" />

      <div className="relative">
        <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

        <KayonDivider className="my-12" />

        {data.yangMengundang ? <p className="tpl-label mb-5 whitespace-pre-line">{data.yangMengundang}</p> : null}
        {groom || bride ? (
          <p className="tpl-display tpl-title text-[2.75rem] leading-tight break-words">
            {groom}
            {groom && bride ? <span className="tpl-amp mx-3 text-2xl italic">&amp;</span> : null}
            {bride}
          </p>
        ) : null}

        <Kayon className="mx-auto mt-14 h-32 w-[5.3rem]" />
        <p className="tpl-label mt-6">Matur Nuwun</p>
      </div>
    </section>
  );
}
