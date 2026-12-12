import type { SectionProps } from "@/templates/_core";
import { RoseDivider, RoseSpray } from "../components/Ornaments";

export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-section--wine overflow-hidden pt-24 pb-40">
      <RoseSpray className="-top-20 -left-16 size-48 -scale-y-100 opacity-80" />
      <RoseSpray className="-right-14 -bottom-6 size-56 -scale-x-100 opacity-80" />

      <div className="relative">
        <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

        <RoseDivider className="my-12" />

        {data.yangMengundang ? <p className="tpl-label mb-5 whitespace-pre-line">{data.yangMengundang}</p> : null}
        {groom || bride ? (
          <p className="tpl-script tpl-title text-[3.5rem] leading-tight break-words">
            {groom}
            {groom && bride ? <span className="tpl-amp tpl-display mx-3 text-3xl">&amp;</span> : null}
            {bride}
          </p>
        ) : null}

        <p className="tpl-label mt-16">Terima Kasih</p>
      </div>
    </section>
  );
}
