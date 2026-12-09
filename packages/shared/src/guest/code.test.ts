import { describe, expect, it } from "vitest";
import { GUEST_CODE_ALPHABET, GUEST_CODE_LENGTH, isGuestCodeFormat } from "./code";

describe("isGuestCodeFormat", () => {
  it("accepts 6 characters of the guest code alphabet", () => {
    expect(isGuestCodeFormat("k7x2p9")).toBe(true);
    expect(isGuestCodeFormat(GUEST_CODE_ALPHABET.slice(0, GUEST_CODE_LENGTH))).toBe(true);
  });

  it("refuses look-alike characters, upper case and the wrong length", () => {
    expect(isGuestCodeFormat("k7x2p0")).toBe(false); // 0
    expect(isGuestCodeFormat("k7x2pl")).toBe(false); // l
    expect(isGuestCodeFormat("K7X2P9")).toBe(false);
    expect(isGuestCodeFormat("k7x2p")).toBe(false);
    expect(isGuestCodeFormat("k7x2p9a")).toBe(false);
    expect(isGuestCodeFormat("")).toBe(false);
    expect(isGuestCodeFormat("andi12")).toBe(false); // a free name is not a code
  });
});
