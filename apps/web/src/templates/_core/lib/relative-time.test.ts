import { describe, expect, it } from "vitest";
import { formatWishTime } from "./relative-time";

const NOW = new Date("2027-06-12T05:00:00.000Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const MINUTE = 60 * 1000;

describe("formatWishTime (docs/features/17-ucapan.md rule 14)", () => {
  it("counts minutes, hours and days", () => {
    expect(formatWishTime(ago(30 * 1000), NOW)).toBe("baru saja");
    expect(formatWishTime(ago(5 * MINUTE), NOW)).toBe("5 menit lalu");
    expect(formatWishTime(ago(59 * MINUTE), NOW)).toBe("59 menit lalu");
    expect(formatWishTime(ago(2 * 60 * MINUTE + 10 * MINUTE), NOW)).toBe("2 jam lalu");
    expect(formatWishTime(ago(3 * 24 * 60 * MINUTE), NOW)).toBe("3 hari lalu");
  });

  it("shows the WIB date from 7 days on", () => {
    expect(formatWishTime(ago(7 * 24 * 60 * MINUTE), NOW)).toBe("5 Jun 2027");
    // 20:00 UTC on 31 May is already 1 June in WIB.
    expect(formatWishTime("2027-05-31T20:00:00.000Z", NOW)).toBe("1 Jun 2027");
  });

  it("reads a time slightly in the future as just now", () => {
    expect(formatWishTime(new Date(NOW.getTime() + 5000).toISOString(), NOW)).toBe("baru saja");
  });
});
