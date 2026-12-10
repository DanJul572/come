import type { SectionProps } from "@/templates/_core";

export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-section--ink pb-32">
      <p className="max-w-sm whitespace-pre-line">{data.teks}</p>
      {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

      <div className="mt-14 border-t border-(--tpl-line) pt-8">
        {data.yangMengundang ? (
          <p className="tpl-kicker mb-6 whitespace-pre-line">{data.yangMengundang}</p>
        ) : null}
        {groom || bride ? (
          <p className="tpl-display text-[3.5rem] break-words">
            {groom}
            {groom && bride ? <span className="mx-3 text-(--tpl-accent) italic">&amp;</span> : null}
            {bride}
          </p>
        ) : null}
      </div>

      <p className="tpl-kicker mt-16 justify-center text-[0.625rem]">
        <span className="tpl-rule w-8" aria-hidden="true" />
        Terima Kasih
        <span className="tpl-rule w-8" aria-hidden="true" />
      </p>
    </section>
  );
}
