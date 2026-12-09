import { isGuestCodeFormat } from "@come/shared";
import { describe, expect, it } from "vitest";
import { generateGuestCode, generateUniqueGuestCode } from "./guest.code";

describe("generateGuestCode", () => {
  it("makes codes in the shared format", () => {
    for (let i = 0; i < 200; i++) expect(isGuestCodeFormat(generateGuestCode())).toBe(true);
  });
});

describe("generateUniqueGuestCode", () => {
  it("skips taken codes and remembers the new one", () => {
    const taken = new Set(["aaaaaa"]);
    const queue = ["aaaaaa", "bbbbbb"];
    expect(generateUniqueGuestCode(taken, () => queue.shift()!)).toBe("bbbbbb");
    expect(taken.has("bbbbbb")).toBe(true);
  });

  it("gives up after 5 tries", () => {
    expect(() => generateUniqueGuestCode(new Set(["aaaaaa"]), () => "aaaaaa")).toThrow();
  });
});
