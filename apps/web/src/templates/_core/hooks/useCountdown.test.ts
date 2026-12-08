import { describe, expect, it } from "vitest";
import { getCountdownParts } from "./useCountdown";

describe("getCountdownParts", () => {
  it("splits the remaining time into days, hours, minutes and seconds", () => {
    const now = Date.parse("2027-06-10T00:00:00Z");
    const target = now + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
    expect(getCountdownParts(target, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, isOver: false });
  });

  it("stops at zero once the event started", () => {
    const now = Date.parse("2027-06-12T02:00:00Z");
    expect(getCountdownParts(now - 60_000, now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, isOver: true });
  });
});
