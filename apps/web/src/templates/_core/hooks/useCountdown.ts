"use client";

import { useEffect, useState } from "react";

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** true from the start time on: show "Acara sedang/telah berlangsung" (fitur 07 §8.8). */
  isOver: boolean;
}

/** Time left from `now` to `target`, never below 0. */
export function getCountdownParts(target: number, now: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor((target - now) / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    isOver: totalSeconds === 0,
  };
}

/**
 * Live countdown to `target` (ms timestamp, see getEventStartTime). Returns null on
 * the server and in the first browser render: the server's clock would not match the
 * guest's, and a mismatch breaks hydration. Stops ticking once the event started.
 */
export function useCountdown(target: number | null): CountdownParts | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (target === null) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= target) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (target === null || now === null) return null;
  return getCountdownParts(target, now);
}
