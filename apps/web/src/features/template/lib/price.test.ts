import { describe, expect, it } from "vitest";
import { formatPriceInput, parsePriceInput } from "./price";

describe("parsePriceInput", () => {
  it("reads only the digits", () => {
    expect(parsePriceInput("150.000")).toBe(150_000);
    expect(parsePriceInput("Rp 150.000")).toBe(150_000);
    expect(parsePriceInput("0")).toBe(0);
  });

  it("returns null when nothing was typed", () => {
    expect(parsePriceInput("")).toBeNull();
    expect(parsePriceInput("Rp")).toBeNull();
  });
});

describe("formatPriceInput", () => {
  it("adds thousands separators while typing", () => {
    expect(formatPriceInput("1500000")).toBe("1.500.000");
    expect(formatPriceInput("15a0")).toBe("150");
    expect(formatPriceInput("")).toBe("");
  });
});
