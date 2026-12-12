import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";
import { SectionHeading } from "../components/SectionHeading";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

function PersonBlock({ person, role }: { person: Person; role: string }) {
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean).join(" & ");
  return (
    <div className="flex flex-col items-center">
      {/* Portrait in an arched window with a magenta-to-cyan neon frame. */}
      <div className="tpl-arch-frame w-[64%]">
        <div className="tpl-arch-photo aspect-3/4">
          <Photo image={person.foto} alt={person.namaLengkap} fallback={person.namaPanggilan.charAt(0)} />
        </div>
      </div>
      <p className="tpl-label tpl-label--cyan mt-9">{role}</p>
      <h3 className="tpl-display tpl-title mt-3 text-[1.5rem] leading-snug">{person.namaLengkap}</h3>
      {person.keteranganAnak || parents ? (
        <p className="mt-4 max-w-[85%] text-(--tpl-muted)">
          {person.keteranganAnak}
          {parents ? (
            <>
              <br />
              <span className="font-medium text-(--tpl-text)">{parents}</span>
            </>
          ) : null}
        </p>
      ) : null}
      {person.instagram ? (
        <a
          href={`https://www.instagram.com/${encodeURIComponent(person.instagram)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="tpl-link mt-4 text-sm"
        >
          @{person.instagram}
        </a>
      ) : null}
    </div>
  );
}

export function Mempelai({ data }: SectionProps<"pernikahan", "mempelai">) {
  return (
    <section className="tpl-section tpl-section--grid">
      <SectionHeading label="Mempelai" title="Kedua Mempelai" />
      <p className="mx-auto mb-14 max-w-xs text-(--tpl-muted)">
        Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami:
      </p>
      <PersonBlock person={data.pria} role="Mempelai Pria" />
      <p aria-hidden="true" className="tpl-display tpl-amp my-10 text-3xl">
        &amp;
      </p>
      <PersonBlock person={data.wanita} role="Mempelai Wanita" />
    </section>
  );
}
