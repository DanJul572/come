import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone, normalizePhoneQuery } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["081234567890", "6281234567890"],
    ["0812-3456-7890", "6281234567890"],
    ["0812.3456.7890", "6281234567890"],
    ["(0812) 3456 7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["812 3456 7890", "6281234567890"],
    ["+60 12-345 6789", "60123456789"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([
    ["", "empty"],
    ["08123", "too short"],
    ["+1234567890123456", "too long"],
    ["0812abcd7890", "letters"],
    ["021-555-1234", "Indonesian landline"],
    ["6012345678", "other country without +"],
    ["+", "only a plus"],
  ])("rejects %j (%s)", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe("formatPhone", () => {
  it("shows Indonesian numbers in the local format", () => {
    expect(formatPhone("6281234567890")).toBe("0812-3456-7890");
    expect(formatPhone("628123456789")).toBe("0812-3456-789");
  });

  it("shows other countries with +", () => {
    expect(formatPhone("60123456789")).toBe("+60123456789");
  });
});

describe("normalizePhoneQuery", () => {
  it.each([
    ["0812-34", "62812" + "34"],
    ["+62 812", "62812"],
    ["3456", "3456"],
    ["(0812)", "62812"],
  ])("%j → %j", (input, expected) => {
    expect(normalizePhoneQuery(input)).toBe(expected);
  });

  it("returns null for text that is not a number", () => {
    expect(normalizePhoneQuery("Ahmad")).toBeNull();
    expect(normalizePhoneQuery("08a")).toBeNull();
    expect(normalizePhoneQuery("")).toBeNull();
  });
});
