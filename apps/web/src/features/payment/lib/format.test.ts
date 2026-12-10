import { describe, expect, it } from "vitest";
import { formatPaidAt } from "./format";

describe("formatPaidAt", () => {
  it("shows the day with its short weekday, never moved by the time zone", () => {
    expect(formatPaidAt("2026-12-08")).toBe("Sel, 8 Des 2026");
    expect(formatPaidAt("2026-01-01")).toBe("Kam, 1 Jan 2026");
  });
});
