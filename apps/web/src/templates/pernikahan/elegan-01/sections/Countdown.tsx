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
      <SectionHeading eyebrow="Menuju Hari Bahagia" title="Save the Date" />
      {parts?.isOver ? (
        <p className="text-lg italic">Acara sedang/telah berlangsung</p>
      ) : (
        <div className="grid grid-cols-4 gap-3">
          {UNITS.map(([unit, label]) => (
            <div key={unit} className="tpl-card px-1 py-4">
              <p className="text-3xl font-semibold text-(--tpl-gold) tabular-nums">
                {parts ? String(parts[unit]).padStart(2, "0") : "–"}
              </p>
              <p className="tpl-eyebrow mt-1 text-[0.625rem]">{label}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
