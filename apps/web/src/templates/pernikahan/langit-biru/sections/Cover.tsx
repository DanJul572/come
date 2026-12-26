import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { CoupleNames } from "../components/CoupleNames";
import { dateParts } from "../components/format";

/**
 * A sky above a white ground. The open button is the sun on the horizon between them, the
 * date runs down the right edge. With a photo, the photo fills the sky (no text on it) and
 * the names move to the ground.
 */
export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const date = dateParts(data.tanggalUtama);

  const names = (
    <h1>
      <CoupleNames groom={groom} bride={bride} />
    </h1>
  );
  const intro = data.teksPengantar ? <p className="tpl-label">{data.teksPengantar}</p> : null;

  return (
    <section className="flex min-h-dvh flex-col">
      <div className="tpl-on-sky relative flex min-h-64 flex-1 flex-col">
        {data.foto ? (
          // The first thing a guest sees, i.e. the LCP element: load it first (fitur 07 rule 10).
          <img
            src={data.foto.url}
            alt=""
            loading="eager"
            fetchPriority="high"
            className="absolute inset-y-0 left-0 h-full w-[calc(100%-3.5rem)] object-cover"
          />
        ) : (
          <div className="flex flex-1 flex-col justify-between pt-9 pr-16 pb-20 pl-7">
            {intro}
            {names}
          </div>
        )}
        {date ? (
          <time dateTime={data.tanggalUtama} className="tpl-vertical absolute top-20 right-4 text-sm">
            {date.weekday}, {date.day} {date.month} {date.year}
          </time>
        ) : null}
        <div className="absolute right-7 -bottom-14 z-10">
          <OpenInvitationButton className="tpl-sun">Buka Undangan</OpenInvitationButton>
        </div>
      </div>

      <div className="px-7 pb-10">
        {data.foto ? (
          <>
            <div className="flex min-h-16 items-center pr-32">{intro}</div>
            <div className="mb-8">{names}</div>
            <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="text-lg font-semibold break-words" />
          </>
        ) : (
          <GuestGreeting
            ctx={ctx}
            className="flex min-h-32 flex-col justify-end pt-16"
            labelClassName="tpl-label"
            nameClassName="text-lg font-semibold break-words"
          />
        )}
      </div>
    </section>
  );
}
