import type { SectionProps } from "@/templates/_core";
import { CornerFlourish, Divider } from "../components/Ornaments";

export function Penutup({ data, content }: SectionProps<"pernikahan", "penutup">) {
  const names = [content.mempelai?.pria.namaPanggilan, content.mempelai?.wanita.namaPanggilan]
    .filter(Boolean)
    .join(" & ");

  return (
    <section className="tpl-section relative overflow-hidden pb-36">
      <CornerFlourish className="bottom-0 left-0" />
      <CornerFlourish className="right-0 bottom-0 -scale-x-100" />
      <p className="mx-auto max-w-sm whitespace-pre-line">{data.teks}</p>
      {data.salamPenutup ? <p className="mt-6 italic">{data.salamPenutup}</p> : null}
      <Divider className="my-8" />
      {data.yangMengundang ? <p className="whitespace-pre-line text-(--tpl-muted)">{data.yangMengundang}</p> : null}
      {names ? <p className="tpl-script mt-6 text-5xl">{names}</p> : null}
    </section>
  );
}
