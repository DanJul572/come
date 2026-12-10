import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MEDIA_NOT_FOUND_MESSAGE } from "../media/constants";
import {
  PAYMENT_AMOUNT_MAX_MESSAGE,
  PAYMENT_AMOUNT_MIN_MESSAGE,
  PAYMENT_PAID_AT_FUTURE_MESSAGE,
  PAYMENT_PAID_AT_TOO_EARLY_MESSAGE,
} from "../payment/constants";
import { paymentInputSchema } from "./payment";

const valid = { amount: 150_000, paidAt: "2026-12-08", method: "TRANSFER" };

function messageOf(input: object): string | undefined {
  const result = paymentInputSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // 10 Dec 2026 00:30 WIB = 9 Dec 17:30 UTC.
  vi.setSystemTime(new Date("2026-12-09T17:30:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("paymentInputSchema", () => {
  it("accepts a payment and empties a blank note and proof", () => {
    expect(paymentInputSchema.parse({ ...valid, note: "  ", proofMediaId: null })).toEqual({
      ...valid,
      note: null,
      proofMediaId: null,
    });
    expect(paymentInputSchema.parse({ ...valid, note: " DP 50% " }).note).toBe("DP 50%");
  });

  it("checks the amount (rule 2)", () => {
    expect(messageOf({ ...valid, amount: 0 })).toBe(PAYMENT_AMOUNT_MIN_MESSAGE);
    expect(messageOf({ ...valid, amount: -5 })).toBe(PAYMENT_AMOUNT_MIN_MESSAGE);
    expect(messageOf({ ...valid, amount: 100_000_001 })).toBe(PAYMENT_AMOUNT_MAX_MESSAGE);
    expect(messageOf({ ...valid, amount: 1.5 })).toBeDefined();
    expect(messageOf({ ...valid, amount: "150000" })).toBeDefined();
    expect(messageOf({ ...valid, amount: 100_000_000 })).toBeUndefined();
  });

  it("uses today in WIB as the latest day (rule 3)", () => {
    // Already 10 December in Jakarta, still 9 December in UTC.
    expect(messageOf({ ...valid, paidAt: "2026-12-10" })).toBeUndefined();
    expect(messageOf({ ...valid, paidAt: "2026-12-11" })).toBe(PAYMENT_PAID_AT_FUTURE_MESSAGE);
  });

  it("refuses invalid and too early dates (rule 3)", () => {
    expect(messageOf({ ...valid, paidAt: "2026-02-30" })).toBe("Format tanggal tidak valid");
    expect(messageOf({ ...valid, paidAt: "08-12-2026" })).toBe("Format tanggal tidak valid");
    expect(messageOf({ ...valid, paidAt: "2019-12-31" })).toBe(PAYMENT_PAID_AT_TOO_EARLY_MESSAGE);
    expect(messageOf({ ...valid, paidAt: "2020-01-01" })).toBeUndefined();
  });

  it("checks the method, the note length and the proof id", () => {
    expect(messageOf({ ...valid, method: "QRIS" })).toBe("Pilih metode pembayaran");
    expect(messageOf({ ...valid, note: "a".repeat(501) })).toBe("Catatan maksimal 500 karakter");
    expect(messageOf({ ...valid, proofMediaId: "bukan-uuid" })).toBe(MEDIA_NOT_FOUND_MESSAGE);
  });
});
