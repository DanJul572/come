import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";
import { SectionHeading } from "../components/SectionHeading";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

/**
 * Each of the couple on a roadside billboard: the photo in a dark frame with lamps on
 * top and two poles under it, the name on a red band across its bottom edge.
 */
function Billboard({ person, role }: { person: Person; role: string }) {
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean).join(" & ");
  return (
    <div>
      <div className="tpl-billboard">
        <span className="tpl-billboard-lamps" aria-hidden="true" />
        <div className="tpl-billboard-face aspect-4/5">
          <Photo image={person.foto} alt={person.namaLengkap} fallback={person.namaPanggilan.charAt(0)} />
          <p className="tpl-billboard-band tpl-display">{person.namaPanggilan}</p>
        </div>
        <span className="tpl-billboard-poles" aria-hidden="true" />
      </div>
      <p className="tpl-label mt-7">{role}</p>
      <h3 className="tpl-display mt-1 text-[2rem] leading-[1.05] font-bold uppercase">{person.namaLengkap}</h3>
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
          className="tpl-link mt-3 inline-block text-sm"
        >
          @{person.instagram}
        </a>
      ) : null}
    </div>
  );
}

export function Mempelai({ data }: SectionProps<"pernikahan", "mempelai">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Mempelai" title="Kedua Mempelai" />
      <p className="mb-12 max-w-sm text-(--tpl-muted)">
        Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami:
      </p>
      <Billboard person={data.pria} role="Mempelai Pria" />
      {/* A round road sign between the two billboards. */}
      <p aria-hidden="true" className="tpl-road-sign tpl-display my-14">
        &amp;
      </p>
      <Billboard person={data.wanita} role="Mempelai Wanita" />
    </section>
  );
}
