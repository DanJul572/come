import type { SectionProps } from "@/templates/_core";
import { CitySkyline, NeonDivider } from "../components/Ornaments";

/** The night city again, with the couple's names as a neon sign above it. */
export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-sky overflow-hidden pt-24 pb-[19rem]">
      <div aria-hidden="true" className="tpl-grid-floor absolute inset-x-0 bottom-0 h-24" />
      <CitySkyline className="absolute inset-x-0 bottom-[5.9rem] h-auto w-full" />

      <div className="relative">
        <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

        <NeonDivider className="my-12" />

        {data.yangMengundang ? <p className="tpl-label mb-5 whitespace-pre-line">{data.yangMengundang}</p> : null}
        {groom || bride ? (
          <p className="tpl-display tpl-title text-[2.125rem] leading-tight font-medium break-words">
            {groom}
            {groom && bride ? <span className="tpl-amp mx-3 text-xl">&amp;</span> : null}
            {bride}
          </p>
        ) : null}

        <p className="tpl-sign mt-10">Terima Kasih</p>
      </div>
    </section>
  );
}
