import type { SectionData, SectionProps } from "@/templates/_core";
import { Photo } from "../components/Photo";
import { SectionHeading } from "../components/SectionHeading";

type Person = SectionData<"pernikahan", "mempelai">["pria"];

function PersonText({ person, role }: { person: Person; role: string }) {
  const parents = [person.namaAyah, person.namaIbu].filter(Boolean).join(" & ");
  return (
    <div>
      <p className="tpl-label">{role}</p>
      <h3 className="tpl-display mt-3 text-[2.125rem]">{person.namaLengkap}</h3>
      {person.keteranganAnak || parents ? (
        <p className="mx-auto mt-3 max-w-xs text-(--tpl-muted)">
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
          className="mt-3 inline-block text-sm tracking-wide text-(--tpl-rose-deep) underline-offset-4 hover:underline"
        >
          @{person.instagram}
        </a>
      ) : null}
    </div>
  );
}

/** Both portraits side by side and overlapping, then the groom and the bride under them. */
export function Mempelai({ data }: SectionProps<"pernikahan", "mempelai">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Mempelai" label="Dua Hati, Satu Janji" />

      <div className="relative mx-auto flex w-fit items-center">
        <div className="tpl-portrait relative z-0 size-36">
          <div className="size-full">
            <Photo image={data.pria.foto} alt={data.pria.namaLengkap} fallback={data.pria.namaPanggilan.charAt(0)} />
          </div>
        </div>
        <div className="tpl-portrait relative z-0 -ml-6 size-36">
          <div className="size-full">
            <Photo
              image={data.wanita.foto}
              alt={data.wanita.namaLengkap}
              fallback={data.wanita.namaPanggilan.charAt(0)}
            />
          </div>
        </div>
        <span
          aria-hidden="true"
          className="tpl-display absolute top-1/2 left-1/2 z-10 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-(--tpl-rose) bg-(--tpl-white) text-xl text-(--tpl-rose)"
        >
          &amp;
        </span>
      </div>

      <p className="mx-auto mt-10 max-w-sm text-(--tpl-muted) italic">
        Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami:
      </p>

      <div className="mt-10 space-y-8">
        <PersonText person={data.pria} role="Mempelai Pria" />
        <div className="mx-auto h-12 w-px bg-(--tpl-line)" aria-hidden="true" />
        <PersonText person={data.wanita} role="Mempelai Wanita" />
      </div>
    </section>
  );
}
