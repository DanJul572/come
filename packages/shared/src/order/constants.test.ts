import { describe, expect, it } from "vitest";
import { addMonths, onlineEndsAtDay } from "./constants";

describe("addMonths", () => {
  it.each([
    ["2026-01-31", 12, "2027-01-31"],
    ["2028-02-29", 12, "2029-02-28"],
    ["2026-01-31", 1, "2026-02-28"],
    ["2026-12-11", 12, "2027-12-11"],
  ])("%s + %i months = %s", (day, months, expected) => {
    expect(addMonths(day, months)).toBe(expected);
  });
});

describe("onlineEndsAtDay (rule 19)", () => {
  it("ends 30 days after the event when that comes first", () => {
    expect(onlineEndsAtDay("2027-03-01", "2026-12-11")).toBe("2027-03-31");
  });
  it("ends 12 months after payment for a far event", () => {
    expect(onlineEndsAtDay("2028-06-01", "2026-12-11")).toBe("2027-12-11");
  });
  it("ends 12 months after payment without an event date", () => {
    expect(onlineEndsAtDay(null, "2026-12-11")).toBe("2027-12-11");
  });
});
