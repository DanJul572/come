"use client";

import { WishForm, WishList, useWishes, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/**
 * Ucapan & Doa (docs/features/17-ucapan.md §8): the form, styled like this template's RSVP
 * form, then the scrolling list. Logic and structure come from _core; the colours of the
 * list are the --tpl-wish-* variables in theme.css.
 */
export function Ucapan({ data, ctx }: SectionProps<"pernikahan", "ucapan">) {
  const wishes = useWishes(ctx);

  return (
    <section className="tpl-section tpl-section--trim">
      <SectionHeading label="Pesan untuk kami" title="Ucapan" />
      {data.teksPengantar ? <p className="mb-10 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}
      <WishForm
        wishes={wishes}
        classes={{
          form: "relative space-y-9",
          label: "tpl-label block",
          input: "tpl-input mt-3",
          closed: "tpl-display text-2xl font-bold uppercase",
        }}
      />
      <WishList list={wishes.list} className="mt-12" />
    </section>
  );
}
