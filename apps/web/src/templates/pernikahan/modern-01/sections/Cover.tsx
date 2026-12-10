import { formatLongDate } from "@come/shared";
import { ArrowDown } from "lucide-react";
import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { formatDottedDate } from "../components/format";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;
  const dotted = formatDottedDate(data.tanggalUtama);

  return (
    <section
      className={`relative flex min-h-dvh flex-col overflow-hidden px-7 pt-10 pb-12 ${withPhoto ? "tpl-on-photo" : ""}`}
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
          <div className="absolute inset-0 bg-linear-to-b from-(--tpl-ink-deep)/55 via-(--tpl-ink-deep)/25 to-(--tpl-ink-deep)/90" />
        </>
      ) : (
        // Large faint ampersand behind the names, only on the plain paper cover.
        <span
          aria-hidden="true"
          className="tpl-display pointer-events-none absolute -right-10 bottom-24 text-[22rem] leading-none text-(--tpl-accent) italic opacity-[0.07] select-none"
        >
          &amp;
        </span>
      )}

      <div className="tpl-rise relative flex items-center gap-3 text-(--tpl-muted)">
        {data.teksPengantar ? <p className="tpl-kicker">{data.teksPengantar}</p> : null}
        <span className="tpl-rule tpl-draw flex-1" aria-hidden="true" />
        {dotted ? (
          <time dateTime={data.tanggalUtama} className="text-xs font-medium tracking-[0.2em] tabular-nums">
            {dotted}
          </time>
        ) : null}
      </div>

      <div className="relative flex flex-1 flex-col justify-center py-12">
        <h1 className="tpl-display tpl-rise text-[4.5rem] break-words">
          <span className="block">{groom}</span>
          {groom && bride ? (
            <span className="block pl-10 text-[3.25rem] text-(--tpl-accent) italic">
              &amp;
            </span>
          ) : null}
          <span className="block text-right">{bride}</span>
        </h1>
        {data.tanggalUtama ? (
          <p className="tpl-rise tpl-rise--late mt-8 text-sm font-medium tracking-[0.18em] uppercase">
            <time dateTime={data.tanggalUtama}>{formatLongDate(data.tanggalUtama)}</time>
          </p>
        ) : null}
      </div>

      <div className="tpl-rise tpl-rise--late relative">
        <GuestGreeting
          ctx={ctx}
          className="border-l-2 border-(--tpl-accent) py-1 pl-4"
          labelClassName="text-xs tracking-[0.2em] text-(--tpl-muted) uppercase"
          nameClassName="tpl-display mt-1 text-2xl break-words"
        />
        <OpenInvitationButton className="tpl-button tpl-button--accent mt-8 w-full">
          Buka Undangan
          <ArrowDown className="size-4" strokeWidth={1.5} />
        </OpenInvitationButton>
      </div>
    </section>
  );
}
