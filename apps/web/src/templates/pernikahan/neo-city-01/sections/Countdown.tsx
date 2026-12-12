"use client";

import { getEventStartTime, useCountdown, type SectionProps } from "@/templates/_core";
import { CitySkyline } from "../components/Ornaments";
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
    <section className="tpl-section tpl-sky overflow-hidden pb-[17.5rem]">
      <div aria-hidden="true" className="tpl-grid-floor absolute inset-x-0 bottom-0 h-20" />
      <CitySkyline className="absolute inset-x-0 bottom-[4.9rem] h-auto w-full opacity-70" />
      <div className="relative">
        <SectionHeading label="Menuju Hari Bahagia" title="Save the Date" />
        {parts?.isOver ? (
          <p className="text-xl">Acara sedang/telah berlangsung</p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {UNITS.map(([unit, label]) => (
              <div key={unit} className="tpl-count-cell py-5">
                <p className="tpl-display tpl-neon-text text-[1.875rem] leading-none tabular-nums">
                  {parts ? String(parts[unit]).padStart(2, "0") : "--"}
                </p>
                <p className="tpl-label mt-3 tracking-[0.18em]">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
