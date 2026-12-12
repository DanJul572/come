import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { formatSpacedDate } from "../components/format";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const date = formatSpacedDate(data.tanggalUtama);

  return (
    <section
      className={`relative flex min-h-dvh flex-col items-center overflow-hidden px-8 pt-16 pb-14 text-center ${
        withPhoto ? "tpl-on-photo bg-(--tpl-ink)" : ""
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
            className="tpl-photo absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-black/45" />
        </>
      ) : (
        // Thin frame inset from the edges, only on the plain white cover.
        <span aria-hidden="true" className="pointer-events-none absolute inset-4 border border-(--tpl-line)" />
      )}

      {data.teksPengantar ? <p className="tpl-label tpl-fade relative">{data.teksPengantar}</p> : null}

      <div className="relative flex flex-1 flex-col items-center justify-center py-12">
        <h1 className="tpl-display tpl-fade text-[3.75rem] leading-[1.05] break-words">
          <span className="block">{groom}</span>
          {groom && bride ? (
            <span className="my-3 block text-2xl text-(--tpl-muted) italic">&amp;</span>
          ) : null}
          <span className="block">{bride}</span>
        </h1>
        {date ? (
          <>
            <span className="tpl-hairline tpl-fade tpl-fade--late mt-10" aria-hidden="true" />
            <time
              dateTime={data.tanggalUtama}
              className="tpl-fade tpl-fade--late mt-6 text-xs font-medium tracking-[0.4em] tabular-nums"
            >
              {date}
            </time>
          </>
        ) : null}
      </div>

      <div className="tpl-fade tpl-fade--later relative w-full">
        <GuestGreeting
          ctx={ctx}
          labelClassName="tpl-label"
          nameClassName="tpl-display mt-2 text-2xl break-words"
        />
        <OpenInvitationButton className="tpl-button tpl-button--solid mt-8 w-full">Buka Undangan</OpenInvitationButton>
      </div>
    </section>
  );
}
