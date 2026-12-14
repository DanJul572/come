import type { SectionProps } from "@/templates/_core";
import { DiamondRule, Monogram } from "../components/Ornaments";

/** The closing words, the hosts, then the names under the monogram. */
export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";

  return (
    <section className="tpl-section pb-32">
      <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
      {data.salamPenutup ? <p className="mt-6 italic">{data.salamPenutup}</p> : null}
      <DiamondRule className="my-10" />
      {data.yangMengundang ? <p className="whitespace-pre-line text-(--tpl-muted)">{data.yangMengundang}</p> : null}
      <Monogram groom={groom} bride={bride} className="mx-auto mt-10 text-(--tpl-rose)" />
      {groom || bride ? (
        <p className="tpl-display mt-5 text-[2.25rem]">{[groom, bride].filter(Boolean).join(" & ")}</p>
      ) : null}
    </section>
  );
}
