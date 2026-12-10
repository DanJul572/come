import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatLongDate, isIsoDate } from "./date";

describe("isIsoDate", () => {
  it("accepts real dates in YYYY-MM-DD", () => {
    expect(isIsoDate("2026-12-12")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });

  it("rejects other formats and impossible dates", () => {
    for (const value of ["", "12-12-2026", "2026-1-5", "2026-02-30", "2027-02-29", "2026-12-12T00:00"]) {
      expect(isIsoDate(value), value).toBe(false);
    }
  });
});

describe("formatLongDate", () => {
  it("formats in Indonesian with the day name", () => {
    expect(formatLongDate("2026-12-12")).toBe("Sabtu, 12 Desember 2026");
    expect(formatLongDate("2027-01-01")).toBe("Jumat, 1 Januari 2027");
  });

  it("returns invalid input unchanged", () => {
    expect(formatLongDate("bukan tanggal")).toBe("bukan tanggal");
  });
});

describe("addDays / daysBetween", () => {
  it("moves across month and year ends", () => {
    expect(addDays("2026-12-10", 7)).toBe("2026-12-17");
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("counts whole days, negative when the target is earlier", () => {
    expect(daysBetween("2026-12-10", "2026-12-17")).toBe(7);
    expect(daysBetween("2026-12-10", "2026-12-10")).toBe(0);
    expect(daysBetween("2026-12-10", "2026-11-30")).toBe(-10);
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
  });
});
