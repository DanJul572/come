"use client";

import { WishForm, WishList, useWishes, type SectionProps } from "@/templates/_core";

/**
 * Title and intro at the right, form and list from the left.
 * Ucapan & Doa (docs/features/17-ucapan.md §8): the form, styled like this template's RSVP
 * form, then the scrolling list. Logic and structure come from _core; the colours of the
 * list are the --tpl-wish-* variables in theme.css.
 */
export function Ucapan({ data, ctx }: SectionProps<"pernikahan", "ucapan">) {
  const wishes = useWishes(ctx);

  return (
    <section className="tpl-section">
      <h2 className="tpl-display tpl-title text-right">Ucapan &amp; Doa</h2>
      {data.teksPengantar ? <p className="mt-4 ml-auto max-w-72 text-right text-(--tpl-muted)">{data.teksPengantar}</p> : null}
      <WishForm
        wishes={wishes}
        classes={{
          form: "relative mt-12 space-y-8",
          label: "tpl-label block",
          input: "tpl-input mt-1",
          closed: "tpl-display mt-10 text-2xl",
        }}
      />
      <WishList list={wishes.list} className="mt-14" />
    </section>
  );
}
