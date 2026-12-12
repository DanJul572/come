import type { SectionProps } from "@/templates/_core";

export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-section--ink pt-24 pb-36">
      <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
      {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

      <span className="tpl-hairline my-14" aria-hidden="true" />

      {data.yangMengundang ? <p className="tpl-label mb-6 whitespace-pre-line">{data.yangMengundang}</p> : null}
      {groom || bride ? (
        <p className="tpl-display text-[3rem] leading-tight break-words">
          {groom}
          {groom && bride ? <span className="mx-3 text-2xl text-(--tpl-muted) italic">&amp;</span> : null}
          {bride}
        </p>
      ) : null}

      <p className="tpl-label mt-20">Terima Kasih</p>
    </section>
  );
}
