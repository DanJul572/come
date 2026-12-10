import { describe, expect, it } from "vitest";
import { pageCountOf, pageItems, pageRange, parsePageParam } from "./pagination";

describe("pageItems", () => {
  it("shows every page when there are few", () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(1, 0)).toEqual([1]);
    expect(pageItems(2, 3)).toEqual([1, 2, 3]);
    expect(pageItems(1, 5)).toEqual([1, 2, "gap", 5]);
    expect(pageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("keeps the first, last and neighbouring pages, with gaps between", () => {
    expect(pageItems(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
    expect(pageItems(1, 20)).toEqual([1, 2, "gap", 20]);
    expect(pageItems(20, 20)).toEqual([1, "gap", 19, 20]);
  });

  it("shows a single left-out page instead of a gap", () => {
    expect(pageItems(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(pageItems(17, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("clamps a page outside the range", () => {
    expect(pageItems(99, 4)).toEqual([1, 2, 3, 4]);
    expect(pageItems(0, 10)).toEqual([1, 2, "gap", 10]);
  });
});

describe("pageRange", () => {
  it("gives the first and last row of the page", () => {
    expect(pageRange(1, 50, 1000)).toEqual({ from: 1, to: 50 });
    expect(pageRange(2, 50, 1000)).toEqual({ from: 51, to: 100 });
    expect(pageRange(3, 50, 120)).toEqual({ from: 101, to: 120 });
    expect(pageRange(1, 50, 12)).toEqual({ from: 1, to: 12 });
    expect(pageRange(1, 50, 0)).toEqual({ from: 0, to: 0 });
  });
});

describe("pageCountOf", () => {
  it("is at least 1", () => {
    expect(pageCountOf(0, 20)).toBe(1);
    expect(pageCountOf(20, 20)).toBe(1);
    expect(pageCountOf(21, 20)).toBe(2);
  });
});

describe("parsePageParam", () => {
  it("accepts positive whole numbers only", () => {
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-2")).toBe(1);
    expect(parsePageParam("2.5")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam("9999999")).toBe(1);
  });
});
