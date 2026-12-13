import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { JakartaSkyline, Kite } from "../components/Ornaments";
import { formatDayName, formatLongDate } from "../components/format";

/**
 * Without a photo: a dusk sky with kites, the couple's names on a green street sign
 * ("Jl. Budi & Ani") with the date on a second plate, the pole planted behind the skyline
 * of Monas, then the road with a zebra crossing, where the greeting and the button stand.
 * Everything is in the flow of the page, so the city never covers the names. Scrolling is
 * locked until the invitation is opened, so on a short screen theme.css makes it smaller.
 * With a photo: the photo under a dusk shade, the same signs, the road at the bottom.
 */
export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const longDate = formatLongDate(data.tanggalUtama);
  const dayName = formatDayName(data.tanggalUtama);

  const signs = (
    <div className="tpl-signpost tpl-fade tpl-fade--late relative">
      <div className="tpl-street-sign">
        <span className="tpl-street-prefix">Jl.</span>
        <h1 className="tpl-display tpl-cover-names break-words">
          {groom}
          {groom && bride ? <span className="tpl-cover-amp"> &amp; </span> : null}
          {bride}
        </h1>
      </div>
      {longDate ? (
        <time dateTime={data.tanggalUtama} className="tpl-street-sign tpl-street-sign--plate">
          {dayName}, {longDate}
        </time>
      ) : null}
      <span className="tpl-pole" aria-hidden="true" />
    </div>
  );

  const greeting = (
    <div className="tpl-fade tpl-fade--later relative w-full">
      <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="tpl-display mt-1 text-[1.625rem] break-words" />
      <OpenInvitationButton className="tpl-button tpl-button--solid mt-6 w-full">Buka Undangan</OpenInvitationButton>
    </div>
  );

  const intro = data.teksPengantar ? (
    <p className="tpl-cover-intro tpl-label tpl-fade relative">{data.teksPengantar}</p>
  ) : null;

  if (data.foto) {
    return (
      <section className="tpl-cover relative flex min-h-dvh flex-col overflow-hidden bg-(--tpl-asphalt)">
        {/* The first thing a guest sees, i.e. the LCP element: load it first (fitur 07 rule 10). */}
        <img
          src={data.foto.url}
          alt=""
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="tpl-photo-shade absolute inset-0" />
        {intro}
        <div className="tpl-cover-main relative flex flex-1 flex-col items-start justify-end">{signs}</div>
        <div className="tpl-road tpl-cover-road relative">{greeting}</div>
      </section>
    );
  }

  return (
    <section className="tpl-cover tpl-dusk relative flex min-h-dvh flex-col overflow-hidden">
      <Kite className="tpl-kite tpl-kite--one absolute" color="var(--tpl-red)" />
      <Kite className="tpl-kite tpl-kite--two absolute" color="var(--tpl-yellow)" />
      {intro}
      <div className="tpl-cover-main relative flex flex-1 flex-col items-start justify-end">{signs}</div>
      <JakartaSkyline sun fit="slice" className="tpl-cover-city tpl-fade relative w-full" />
      <div className="tpl-road tpl-cover-road relative">{greeting}</div>
    </section>
  );
}
