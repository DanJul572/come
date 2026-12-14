import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { Monogram } from "../components/Ornaments";
import { dateParts } from "../components/format";

/**
 * A white invitation card with a double line, lying on soft pink paper: the monogram at
 * the top, the names in the middle, the date between two lines, the greeting at the bottom.
 */
export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const date = dateParts(data.tanggalUtama);

  return (
    <section className={`relative flex min-h-dvh flex-col p-4 ${withPhoto ? "" : "bg-(--tpl-blush)"}`}>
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
          <div className="absolute inset-0 bg-linear-to-b from-[#4b3a3f]/35 via-[#4b3a3f]/45 to-[#4b3a3f]/75" />
        </>
      ) : null}

      <div
        className={`tpl-cover-frame relative flex flex-1 flex-col items-center justify-between px-6 py-10 text-center ${
          withPhoto
            ? "border border-white/70 text-white"
            : "tpl-card text-(--tpl-text)"
        }`}
      >
        <div className="tpl-fade flex flex-col items-center">
          <Monogram groom={groom} bride={bride} className={withPhoto ? "text-white" : "text-(--tpl-rose)"} />
          {data.teksPengantar ? (
            <p className={`tpl-label mt-5 ${withPhoto ? "text-white/90" : ""}`}>{data.teksPengantar}</p>
          ) : null}
        </div>

        <div className="tpl-fade tpl-fade--late tpl-cover-gap my-8 flex w-full flex-col items-center">
          <h1 className="tpl-display tpl-cover-names text-[3.25rem] break-words">
            <span className="block">{groom}</span>
            {groom && bride ? (
              <span
                className={`tpl-serif my-1 block text-2xl italic ${
                  withPhoto ? "text-white/85" : "text-(--tpl-rose)"
                }`}
              >
                dan
              </span>
            ) : null}
            <span className="block">{bride}</span>
          </h1>

          {date ? (
            <div className="tpl-cover-gap mt-8 flex w-full max-w-72 items-center gap-3">
              <span className={`h-px flex-1 ${withPhoto ? "bg-white/60" : "bg-(--tpl-line)"}`} aria-hidden="true" />
              <time dateTime={data.tanggalUtama} className="text-sm tracking-[0.2em] uppercase">
                {date.weekday} · {date.day} {date.month} {date.year}
              </time>
              <span className={`h-px flex-1 ${withPhoto ? "bg-white/60" : "bg-(--tpl-line)"}`} aria-hidden="true" />
            </div>
          ) : null}
        </div>

        <div className="tpl-fade tpl-fade--late flex w-full flex-col items-center">
          <GuestGreeting
            ctx={ctx}
            className="w-full max-w-xs"
            labelClassName={`text-sm italic ${withPhoto ? "text-white/80" : "text-(--tpl-muted)"}`}
            nameClassName="mt-1 text-xl font-medium break-words"
          />
          <OpenInvitationButton
            className={`tpl-button mt-6 w-full max-w-xs ${withPhoto ? "tpl-button--light" : "tpl-button--solid"}`}
          >
            Buka Undangan
          </OpenInvitationButton>
        </div>
      </div>
    </section>
  );
}
