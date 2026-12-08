import { describe, expect, it } from "vitest";
import { formatDateTime, formatDay, formatRupiah, formatThousands } from "./format";

describe("formatDateTime", () => {
  it("shows the time in WIB regardless of the machine's time zone", () => {
    // 04:05 UTC = 11:05 WIB (UTC+7)
    expect(formatDateTime("2026-12-08T04:05:00.000Z")).toBe("8 Des 2026, 11.05 WIB");
  });
});

describe("formatThousands / formatRupiah", () => {
  it("uses a dot as thousands separator", () => {
    expect(formatThousands(150_000)).toBe("150.000");
    expect(formatThousands(0)).toBe("0");
    expect(formatRupiah(1_250_000)).toBe("Rp1.250.000");
  });
});

describe("formatDay", () => {
  it("formats a calendar day without moving it to another day", () => {
    expect(formatDay("2026-12-12")).toBe("12 Des 2026");
    expect(formatDay("2027-01-01")).toBe("1 Jan 2027");
  });
});
