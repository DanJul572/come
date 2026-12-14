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
    <section className="tpl-section">
      <SectionHeading title="Hitung Mundur" label="Menuju Hari Bahagia" />
      {parts?.isOver ? (
        <p className="text-lg italic">Acara sedang/telah berlangsung</p>
      ) : (
        <div className="flex justify-center gap-2.5">
          {UNITS.map(([unit, label]) => (
            <div
              key={unit}
              className="flex size-[4.5rem] flex-col items-center justify-center rounded-full border border-(--tpl-rose) bg-(--tpl-white) outline-1 outline-offset-3 outline-(--tpl-line)"
            >
              <span className="tpl-display text-[1.75rem] leading-none text-(--tpl-rose-deep) tabular-nums">
                {parts ? String(parts[unit]).padStart(2, "0") : "–"}
              </span>
              <span className="mt-1 text-[0.625rem] tracking-[0.18em] text-(--tpl-muted) uppercase">{label}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
