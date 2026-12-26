import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

function Details({ person }: { person: Person }) {
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean);
  return (
    <>
      {person.keteranganAnak ? <p className="tpl-label">{person.keteranganAnak}</p> : null}
      {parents.length > 0 ? <p className="leading-normal">{parents.join(" & ")}</p> : null}
      {person.instagram ? (
        <a
          href={`https://www.instagram.com/${encodeURIComponent(person.instagram)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="tpl-link max-w-full break-all"
        >
          @{person.instagram}
        </a>
      ) : null}
    </>
  );
}

function PersonPhoto({ person }: { person: Person }) {
  return <Photo image={person.foto} alt={person.namaLengkap} fallback={person.namaPanggilan.charAt(0)} />;
}

/**
 * Two different compositions: the groom's photo touches the left edge with his name under
 * it; the bride's name comes first and her photo touches the right edge, details beside it.
 */
export function Mempelai({ data }: SectionProps<"pernikahan", "mempelai">) {
  const { pria, wanita } = data;
  return (
    <section className="tpl-section">
      <h2 className="tpl-display tpl-title">Kedua Mempelai</h2>
      <p className="mt-5 max-w-72 text-(--tpl-muted)">
        Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami:
      </p>

      <article className="mt-14">
        <div className="-ml-7 flex items-end gap-3">
          <div className="aspect-4/5 w-[74%]">
            <PersonPhoto person={pria} />
          </div>
          <p className="tpl-label tpl-vertical">Mempelai pria</p>
        </div>
        <h3 className="tpl-display mt-7 mb-3 text-[2rem] break-words">{pria.namaLengkap}</h3>
        <Details person={pria} />
      </article>

      <article className="mt-24">
        <p className="tpl-label text-right">Mempelai wanita</p>
        <h3 className="tpl-display mt-1 text-right text-[2rem] break-words">{wanita.namaLengkap}</h3>
        <div className="-mr-7 mt-7 flex gap-5">
          <div className="min-w-0 flex-1 self-end">
            <Details person={wanita} />
          </div>
          <div className="aspect-3/4 w-[60%] shrink-0">
            <PersonPhoto person={wanita} />
          </div>
        </div>
      </article>
    </section>
  );
}
