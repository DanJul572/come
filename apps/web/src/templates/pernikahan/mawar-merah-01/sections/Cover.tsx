import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { FallingPetals, RoseSpray } from "../components/Ornaments";
import { formatLongDate } from "../components/format";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const date = formatLongDate(data.tanggalUtama);

  return (
    <section
      className={`relative flex min-h-dvh flex-col items-center overflow-hidden px-8 pt-20 pb-14 text-center ${
        withPhoto ? "tpl-on-photo bg-(--tpl-wine)" : "tpl-cover-plain"
      }`}
    >
      {data.foto ? (
        <>
          {/* The first thing a guest sees, i.e. the LCP element: load it first (fitur 07 rule 10). */}
          <img
            src={data.foto.url}
            alt=""
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="tpl-photo-shade absolute inset-0" />
        </>
      ) : null}

      <FallingPetals />
      <RoseSpray className="tpl-sway -top-8 -right-10 size-56 -scale-x-100 -scale-y-100" />
      <RoseSpray className="tpl-sway tpl-sway--late -bottom-10 -left-12 size-56" />

      {data.teksPengantar ? <p className="tpl-label tpl-fade relative">{data.teksPengantar}</p> : null}

      <div className="relative flex flex-1 flex-col items-center justify-center py-12">
        <h1 className="tpl-script tpl-title tpl-fade text-[4.25rem] leading-[1.1] break-words">
          <span className="block">{groom}</span>
          {groom && bride ? <span className="tpl-amp tpl-display my-1 block text-3xl">&amp;</span> : null}
          <span className="block">{bride}</span>
        </h1>
        {date ? (
          <time
            dateTime={data.tanggalUtama}
            className="tpl-date-band tpl-fade tpl-fade--late mt-10 text-xs font-medium tracking-[0.24em] uppercase"
          >
            {date}
          </time>
        ) : null}
      </div>

      <div className="tpl-fade tpl-fade--later relative w-full">
        <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="tpl-display mt-2 text-2xl break-words" />
        <OpenInvitationButton className="tpl-button tpl-button--solid mt-8 w-full">Buka Undangan</OpenInvitationButton>
      </div>
    </section>
  );
}
