import { describe, expect, it } from "vitest";
import { defaultPaymentAmount, formatRupiah, parseRupiahInput } from "./amount";

describe("formatRupiah", () => {
  it("writes whole rupiah with dots", () => {
    expect(formatRupiah(150_000)).toBe("Rp150.000");
    expect(formatRupiah(100_000_000)).toBe("Rp100.000.000");
    expect(formatRupiah(0)).toBe("Rp0");
  });
});

describe("parseRupiahInput", () => {
  it("keeps only the digits", () => {
    expect(parseRupiahInput("Rp150.000")).toBe(150_000);
    expect(parseRupiahInput("150000")).toBe(150_000);
    expect(parseRupiahInput(" 1.500 ")).toBe(1_500);
    expect(parseRupiahInput("007")).toBe(7);
    expect(parseRupiahInput("0")).toBe(0);
  });

  it("is null without a digit", () => {
    expect(parseRupiahInput("")).toBeNull();
    expect(parseRupiahInput("Rp")).toBeNull();
  });
});

describe("defaultPaymentAmount (rule 11)", () => {
  it("is the template price for the first payment", () => {
    expect(defaultPaymentAmount(150_000, 0)).toBe(150_000);
  });

  it("is what is still missing after a down payment", () => {
    expect(defaultPaymentAmount(150_000, 50_000)).toBe(100_000);
  });

  it("is the price again once the total reached it", () => {
    expect(defaultPaymentAmount(150_000, 150_000)).toBe(150_000);
    expect(defaultPaymentAmount(150_000, 200_000)).toBe(150_000);
  });

  it("is empty when the template has no price", () => {
    expect(defaultPaymentAmount(0, 0)).toBeNull();
  });
});
