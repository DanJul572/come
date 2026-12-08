import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";
import { SectionHeading } from "../components/SectionHeading";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

function PersonCard({ person }: { person: Person }) {
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean).join(" & ");
  return (
    <div className="flex flex-col items-center">
      <div className="tpl-arch h-64 w-48">
        <Photo image={person.foto} alt={person.namaLengkap} fallback={person.namaPanggilan.charAt(0)} />
      </div>
      <h3 className="tpl-script mt-6 text-4xl">{person.namaLengkap}</h3>
      {person.keteranganAnak || parents ? (
        <p className="mt-3 text-(--tpl-muted)">
          {person.keteranganAnak}
          {parents ? (
            <>
              <br />
              <span className="font-semibold text-(--tpl-text)">{parents}</span>
            </>
          ) : null}
        </p>
      ) : null}
      {person.instagram ? (
        <a
          href={`https://www.instagram.com/${encodeURIComponent(person.instagram)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 text-sm text-(--tpl-gold) underline-offset-4 hover:underline"
        >
          @{person.instagram}
        </a>
      ) : null}
    </div>
  );
}

export function Mempelai({ data }: SectionProps<"pernikahan", "mempelai">) {
  return (
    <section className="tpl-section tpl-section--tinted">
      <SectionHeading eyebrow="Mempelai" title="Pengantin" />
      <p className="mx-auto mb-12 max-w-sm text-(--tpl-muted)">
        Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami:
      </p>
      <PersonCard person={data.pria} />
      <p className="tpl-script my-10 text-6xl">&amp;</p>
      <PersonCard person={data.wanita} />
    </section>
  );
}
