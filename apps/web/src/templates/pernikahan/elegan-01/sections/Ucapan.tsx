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
    <section className="tpl-section">
      <SectionHeading eyebrow="Doa Restu" title="Ucapan & Doa" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}
      <WishForm
        wishes={wishes}
        classes={{
          form: "tpl-card relative space-y-5 text-left",
          label: "mb-1.5 block text-sm font-semibold",
          input: "tpl-input",
          closed: "tpl-card italic",
        }}
      />
      <WishList list={wishes.list} className="mt-10" />
    </section>
  );
}
