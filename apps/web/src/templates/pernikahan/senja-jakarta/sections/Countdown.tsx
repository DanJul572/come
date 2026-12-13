"use client";

import { getEventStartTime, useCountdown, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

const UNITS = [
  ["days", "Hari"],
  ["hours", "Jam"],
  ["minutes", "Menit"],
  ["seconds", "Detik"],
] as const;

/**
 * A departure board at the station: amber split-flap digits counting down to the FIRST
 * event (the category only allows countdown when acara has one), whose name is the
 * destination.
 */
export function Countdown({ content }: SectionProps<"pernikahan", "countdown">) {
  const firstEvent = content.acara?.items[0];
  const parts = useCountdown(firstEvent ? getEventStartTime(firstEvent) : null);

  return (
    <section className="tpl-section tpl-section--dark">
      <SectionHeading label="Menuju hari bahagia" title="Save the Date" />
      <div className="tpl-board">
        <div className="tpl-board-head">
          <span>Keberangkatan</span>
          <span className="tpl-board-status">Tepat waktu</span>
        </div>
        {parts?.isOver ? (
          <p className="tpl-board-over tpl-display">Acara sedang/telah berlangsung</p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {UNITS.map(([unit, label]) => (
              <div key={unit}>
                <p className="tpl-flap tpl-display tabular-nums">{parts ? String(parts[unit]).padStart(2, "0") : "--"}</p>
                <p className="tpl-board-unit">{label}</p>
              </div>
            ))}
          </div>
        )}
        {firstEvent?.namaAcara ? (
          <p className="tpl-board-dest">
            <span className="tpl-board-key">Tujuan</span>
            <span className="tpl-display">{firstEvent.namaAcara}</span>
          </p>
        ) : null}
      </div>
    </section>
  );
}
