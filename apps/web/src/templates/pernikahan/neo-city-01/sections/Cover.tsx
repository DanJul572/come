import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { CitySkyline } from "../components/Ornaments";
import { formatDotDate, formatLongDate } from "../components/format";

/**
 * Without a photo: a night sky with a neon ring behind the names, then the skyline and the
 * grid floor IN the flow of the page, with the greeting standing on the floor. Being in the
 * flow, the city can never cover the names or the date. Scrolling is locked until the
 * invitation is opened, so on a short screen theme.css makes everything smaller to keep the
 * button in view.
 * With a photo: the photo under a dark shade, the names centred, the greeting at the bottom.
 */
export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const dotDate = formatDotDate(data.tanggalUtama);
  const longDate = formatLongDate(data.tanggalUtama);

  const names = (
    <h1 className="tpl-display tpl-title tpl-cover-names tpl-fade tpl-fade--late relative leading-[1.1] font-medium break-words">
      <span className="block">{groom}</span>
      {groom && bride ? <span className="tpl-amp my-2 block text-xl">&amp;</span> : null}
      <span className="block">{bride}</span>
    </h1>
  );

  const date = dotDate ? (
    <time dateTime={data.tanggalUtama} className="tpl-date-sign tpl-fade tpl-fade--late relative">
      <span className="tpl-display text-lg tracking-[0.14em] tabular-nums">{dotDate}</span>
      <span className="sr-only">{longDate}</span>
    </time>
  ) : null;

  const greeting = (
    <div className="tpl-fade tpl-fade--later relative w-full">
      <GuestGreeting ctx={ctx} labelClassName="tpl-label" nameClassName="tpl-display mt-2 text-xl break-words" />
      <OpenInvitationButton className="tpl-button tpl-button--solid mt-7 w-full">Buka Undangan</OpenInvitationButton>
    </div>
  );

  const intro = data.teksPengantar ? <p className="tpl-label tpl-fade relative px-8">{data.teksPengantar}</p> : null;

  if (data.foto) {
    return (
      <section className="tpl-cover relative flex min-h-dvh flex-col items-center overflow-hidden bg-(--tpl-night) pb-14 text-center">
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
        <div className="relative flex flex-1 flex-col items-center justify-center px-8 py-8">
          {names}
          {date}
        </div>
        <div className="relative w-full px-8">{greeting}</div>
      </section>
    );
  }

  return (
    <section className="tpl-cover tpl-sky relative flex min-h-dvh flex-col items-center overflow-hidden text-center">
      {intro}
      <div className="tpl-cover-main relative flex flex-1 flex-col items-center justify-center">
        <div className="relative flex flex-col items-center">
          {/* A neon ring rising behind the names. */}
          <div
            aria-hidden="true"
            className="tpl-ring tpl-cover-ring absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          />
          {names}
        </div>
        {date}
      </div>
      <CitySkyline fit="slice" className="tpl-cover-city tpl-fade relative w-full" />
      {/* The grid floor in front of the city, moving towards the guest who stands on it. */}
      <div className="tpl-grid-floor tpl-cover-floor relative w-full">{greeting}</div>
    </section>
  );
}
