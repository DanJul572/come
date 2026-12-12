import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { Contours, MountainRange } from "../components/Ornaments";
import { formatLongDate } from "../components/format";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const date = formatLongDate(data.tanggalUtama);

  return (
    <section
      className={`relative flex min-h-dvh flex-col items-center overflow-hidden px-8 pt-20 text-center ${
        withPhoto ? "tpl-on-photo bg-(--tpl-night)" : "tpl-cover-plain"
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
        <Contours />
      )}

      {data.teksPengantar ? <p className="tpl-label tpl-fade relative">{data.teksPengantar}</p> : null}

      <div className="relative flex flex-1 flex-col items-center justify-center py-10">
        <h1 className="tpl-display tpl-title tpl-fade text-[3.5rem] leading-[1.05] break-words">
          <span className="block">{groom}</span>
          {groom && bride ? <span className="tpl-amp my-2 block text-3xl italic">&amp;</span> : null}
          <span className="block">{bride}</span>
        </h1>
        {date ? (
          <time
            dateTime={data.tanggalUtama}
            className="tpl-trail-sign tpl-fade tpl-fade--late mt-8 text-xs font-semibold tracking-[0.24em] uppercase"
          >
            {date}
          </time>
        ) : null}
      </div>

      {/* The guest greeting and button stand on the near ridge, which runs on below the mountains. */}
      <div className="relative -mx-8 w-[calc(100%+4rem)]">
        {withPhoto ? null : <MountainRange />}
        <div className="tpl-cover-foot px-8 pb-14">
          <div className="tpl-fade tpl-fade--later">
            <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="tpl-display mt-2 text-2xl break-words" />
            <OpenInvitationButton className="tpl-button tpl-button--solid mt-6 w-full">Buka Undangan</OpenInvitationButton>
          </div>
        </div>
      </div>
    </section>
  );
}
