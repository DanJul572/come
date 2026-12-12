"use client";

import { getEventStartTime, useCountdown, type SectionProps } from "@/templates/_core";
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
    <section className="tpl-section tpl-section--ink">
      <SectionHeading label="Menuju Hari Bahagia" title="Save the Date" />
      {parts?.isOver ? (
        <p className="tpl-display text-xl italic">Acara sedang/telah berlangsung</p>
      ) : (
        <div className="grid grid-cols-4">
          {UNITS.map(([unit, label]) => (
            <div key={unit}>
              <p className="tpl-display text-[2.75rem] leading-none tabular-nums">
                {parts ? String(parts[unit]).padStart(2, "0") : "–"}
              </p>
              <p className="tpl-label mt-4 tracking-[0.24em]">{label}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
