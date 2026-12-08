import { describe, expect, it } from "vitest";
import { formatLongDate, isIsoDate } from "./date";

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
