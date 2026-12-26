"use client";

import { getEventStartTime, useCountdown, type SectionProps } from "@/templates/_core";

const SMALL_UNITS = [
  ["hours", "jam"],
  ["minutes", "menit"],
  ["seconds", "detik"],
] as const;

/**
 * One very large number of days, the rest on a single line under the horizon. Counts down
 * to the FIRST event (the category only allows countdown when acara has one).
 */
export function Countdown({ content }: SectionProps<"pernikahan", "countdown">) {
  const firstEvent = content.acara?.items[0];
  const parts = useCountdown(firstEvent ? getEventStartTime(firstEvent) : null);

  return (
    <section className="tpl-section tpl-on-sky pt-16 pb-10">
      <h2 className="text-right">Menuju hari bahagia</h2>
      {parts?.isOver ? (
        <p className="tpl-display mt-16 mb-6 text-[2rem]">Acara sedang/telah berlangsung</p>
      ) : (
        <>
          <p className="mt-10 flex items-baseline gap-3">
            <span className="tpl-display text-[8.5rem] leading-[0.85] tabular-nums">{parts ? parts.days : "–"}</span>
            <span className="text-lg">hari</span>
          </p>
          <p className="-mx-7 mt-4 flex justify-between border-t border-(--tpl-text) px-7 pt-5">
            {SMALL_UNITS.map(([unit, label]) => (
              <span key={unit}>
                <span className="tpl-display mr-1.5 text-[1.75rem] tabular-nums">
                  {parts ? String(parts[unit]).padStart(2, "0") : "–"}
                </span>
                {label}
              </span>
            ))}
          </p>
        </>
      )}
    </section>
  );
}
