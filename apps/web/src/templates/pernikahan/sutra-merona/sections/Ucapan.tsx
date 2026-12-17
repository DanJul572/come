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
      <SectionHeading title="Ucapan" label="Doa & Restu" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}
      <WishForm
        wishes={wishes}
        classes={{
          form: "relative space-y-6 border-t-2 border-(--tpl-rose) bg-(--tpl-white) px-5 pt-7 pb-6 text-left shadow-[0_0_0_1px_var(--tpl-line)]",
          label: "tpl-label mb-2 block",
          input: "tpl-input",
          closed: "tpl-card italic",
        }}
      />
      <WishList list={wishes.list} className="mt-10" />
    </section>
  );
}
