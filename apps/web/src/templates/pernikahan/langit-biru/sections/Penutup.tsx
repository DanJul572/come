import type { SectionProps } from "@/templates/_core";
import { CoupleNames } from "../components/CoupleNames";

/** The cover upside down: the words on white, the sky below them with the sun half set. */
export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";

  return (
    <section>
      <div className="relative overflow-hidden px-7 pt-24 pb-36">
        <p className="whitespace-pre-line">{data.teks}</p>
        {data.salamPenutup ? <p className="mt-5 text-(--tpl-muted)">{data.salamPenutup}</p> : null}
        <span aria-hidden="true" className="absolute -bottom-14 left-7 size-28 rounded-full bg-(--tpl-deep)" />
      </div>
      <div className="tpl-on-sky px-7 pt-10 pb-28 text-right">
        {data.yangMengundang ? (
          <p className="ml-auto max-w-60 whitespace-pre-line text-(--tpl-muted)">{data.yangMengundang}</p>
        ) : null}
        {groom || bride ? (
          <p className="mt-10">
            <CoupleNames groom={groom} bride={bride} />
          </p>
        ) : null}
      </div>
    </section>
  );
}
