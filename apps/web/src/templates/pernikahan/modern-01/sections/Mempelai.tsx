import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";
import { SectionHeading } from "../components/SectionHeading";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

/** Photo on one side, text aligned to the same side: the groom left, the bride right. */
function PersonBlock({ person, role, side }: { person: Person; role: string; side: "left" | "right" }) {
  const right = side === "right";
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean).join(" & ");
  return (
    <div className={`flex flex-col ${right ? "items-end text-right" : "items-start"}`}>
      <div className={`tpl-frame aspect-3/4 w-[72%] ${right ? "tpl-frame--left" : ""}`}>
        <Photo image={person.foto} alt={person.namaLengkap} fallback={person.namaPanggilan.charAt(0)} />
      </div>
      <p className="tpl-kicker mt-8">{role}</p>
      <h3 className="tpl-display mt-2 text-[2rem]">{person.namaLengkap}</h3>
      {person.keteranganAnak || parents ? (
        <p className="mt-3 max-w-[85%] text-(--tpl-muted)">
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
          className="mt-3 text-sm font-medium text-(--tpl-accent) underline-offset-4 hover:underline"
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
      <PersonBlock person={data.pria} role="The Groom" side="left" />
      <p aria-hidden="true" className="tpl-display my-10 text-center text-7xl text-(--tpl-accent) italic">
        &amp;
      </p>
      <PersonBlock person={data.wanita} role="The Bride" side="right" />
    </section>
  );
}
