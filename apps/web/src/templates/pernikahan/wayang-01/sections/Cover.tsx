import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { Kayon } from "../components/Ornaments";
import { formatLongDate } from "../components/format";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const date = formatLongDate(data.tanggalUtama);

  return (
    <section
      className={`tpl-dark relative flex min-h-dvh flex-col items-center overflow-hidden px-8 pt-16 pb-14 text-center ${
        withPhoto ? "bg-(--tpl-shadow)" : "tpl-kelir"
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
      ) : (
        // The glow of the blencong (oil lamp) on the screen, flickering softly.
        <div aria-hidden="true" className="tpl-blencong absolute inset-0" />
      )}
      <div aria-hidden="true" className="tpl-tumpal absolute inset-x-0 top-0" />
      <div aria-hidden="true" className="tpl-tumpal tpl-tumpal--down absolute inset-x-0 bottom-0" />

      {data.teksPengantar ? <p className="tpl-label tpl-fade relative">{data.teksPengantar}</p> : null}

      <div className="relative flex flex-1 flex-col items-center justify-center py-8">
        <Kayon className="tpl-kayon-sway tpl-fade h-44 w-[7.3rem]" />
        <h1 className="tpl-display tpl-title tpl-fade tpl-fade--late mt-8 text-[3.25rem] leading-[1.08] break-words">
          <span className="block">{groom}</span>
          {groom && bride ? <span className="tpl-amp my-1 block text-2xl italic">&amp;</span> : null}
          <span className="block">{bride}</span>
        </h1>
        {date ? (
          <time
            dateTime={data.tanggalUtama}
            className="tpl-date-band tpl-fade tpl-fade--late mt-8 text-sm font-semibold tracking-[0.24em] uppercase"
          >
            {date}
          </time>
        ) : null}
      </div>

      <div className="tpl-fade tpl-fade--later relative w-full">
        <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="tpl-display mt-2 text-2xl break-words" />
        <OpenInvitationButton className="tpl-button tpl-button--solid mt-7 w-full">Buka Undangan</OpenInvitationButton>
      </div>
    </section>
  );
}
