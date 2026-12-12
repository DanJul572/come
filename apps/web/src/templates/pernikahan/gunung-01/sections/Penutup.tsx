import type { SectionProps } from "@/templates/_core";
import { MountainRange, PeakDivider, Stars } from "../components/Ornaments";

export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan;
  const bride = content.mempelai?.wanita.namaPanggilan;

  return (
    <section className="tpl-section tpl-section--night overflow-hidden pt-24 pb-56">
      <Stars />
      <MountainRange className="absolute inset-x-0 bottom-0" />

      <div className="relative">
        <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-6 text-(--tpl-muted)">{data.salamPenutup}</p> : null}

        <PeakDivider className="my-12" />

        {data.yangMengundang ? <p className="tpl-label mb-5 whitespace-pre-line">{data.yangMengundang}</p> : null}
        {groom || bride ? (
          <p className="tpl-display tpl-title text-[2.75rem] leading-tight break-words">
            {groom}
            {groom && bride ? <span className="tpl-amp mx-3 text-3xl italic">&amp;</span> : null}
            {bride}
          </p>
        ) : null}

        <p className="tpl-label mt-14">Sampai Jumpa di Puncak</p>
      </div>
    </section>
  );
}
