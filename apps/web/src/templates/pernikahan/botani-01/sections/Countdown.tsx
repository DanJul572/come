"use client";

import { getEventStartTime, useCountdown, type SectionProps } from "@/templates/_core";
import { Branch } from "../components/Ornaments";
import { SectionHeading } from "../components/SectionHeading";

const UNITS = [
  ["days", "Hari"],
  ["hours", "Jam"],
  ["minutes", "Menit"],
  ["seconds", "Detik"],
] as const;

/** Counts down to the FIRST event (the category only allows countdown when acara has one). */
export function Countdown({ content }: SectionProps<"pernikahan", "countdown">) {
  const firstEvent = content.acara?.items[0];
  const parts = useCountdown(firstEvent ? getEventStartTime(firstEvent) : null);

  return (
    <section className="tpl-section tpl-section--forest overflow-hidden">
      <Branch className="-top-4 -right-12 size-44 rotate-180 opacity-60" />
      <Branch className="-bottom-6 -left-12 size-44 opacity-60" />
      <div className="relative">
        <SectionHeading label="Menuju Hari Bahagia" title="Save the Date" />
        {parts?.isOver ? (
          <p className="tpl-display text-xl italic">Acara sedang/telah berlangsung</p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {UNITS.map(([unit, label]) => (
              <div key={unit} className="tpl-count-cell py-5">
                <p className="tpl-display text-[2.25rem] leading-none tabular-nums">
                  {parts ? String(parts[unit]).padStart(2, "0") : "–"}
                </p>
                <p className="tpl-label mt-3 tracking-[0.2em]">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
