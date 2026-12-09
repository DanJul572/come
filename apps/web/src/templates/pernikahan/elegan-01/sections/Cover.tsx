import { formatLongDate } from "@come/shared";
import { GuestGreeting, OpenInvitationButton, type SectionProps } from "@/templates/_core";
import { CornerFlourish } from "../components/Ornaments";

export function Cover({ data, content, ctx }: SectionProps<"pernikahan", "cover">) {
  const groom = content.mempelai?.pria.namaPanggilan ?? "";
  const bride = content.mempelai?.wanita.namaPanggilan ?? "";
  const withPhoto = data.foto !== null;

  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-8 py-16 text-center">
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
          <div className="absolute inset-0 bg-linear-to-b from-black/30 via-black/45 to-black/70" />
        </>
      ) : (
        <>
          <CornerFlourish className="top-0 left-0 -scale-y-100" />
          <CornerFlourish className="top-0 right-0 rotate-180" />
          <CornerFlourish className="bottom-0 left-0" />
          <CornerFlourish className="right-0 bottom-0 -scale-x-100" />
        </>
      )}

      <div className={`tpl-rise relative flex flex-col items-center ${withPhoto ? "text-white" : ""}`}>
        {data.teksPengantar ? (
          <p className={`tpl-eyebrow ${withPhoto ? "text-white/85" : ""}`}>{data.teksPengantar}</p>
        ) : null}
        <h1 className={`tpl-script mt-5 text-6xl ${withPhoto ? "text-white" : ""}`}>
          {groom}
          {groom && bride ? <span className="mx-2 block text-4xl">&amp;</span> : null}
          {bride}
        </h1>
        {data.tanggalUtama ? (
          <p className="mt-6 text-lg tracking-wide">
            <time dateTime={data.tanggalUtama}>{formatLongDate(data.tanggalUtama)}</time>
          </p>
        ) : null}

        <GuestGreeting
          ctx={ctx}
          className={`mt-12 w-full max-w-xs rounded-2xl border px-6 py-4 ${
            withPhoto ? "border-white/40 bg-black/20" : "border-(--tpl-gold-soft) bg-(--tpl-bg)/80"
          }`}
          labelClassName={`text-sm ${withPhoto ? "text-white/80" : "text-(--tpl-muted)"}`}
          nameClassName="mt-1 text-xl font-semibold break-words"
        />

        <OpenInvitationButton className={`tpl-button tpl-button--solid mt-8 ${withPhoto ? "border-white" : ""}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.5]">
            <path d="M3 7l9 6 9-6M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z" />
          </svg>
          Buka Undangan
        </OpenInvitationButton>
      </div>
    </section>
  );
}
