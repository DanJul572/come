import { describe, expect, it } from "vitest";
import { pernikahan } from "../categories";
import { DEFAULT_PAGE_TITLE, getDemoPageTitle, getPageTitle } from "./page-title";

describe("getPageTitle", () => {
  it("puts the category prefix before the title (rule 4)", () => {
    expect(getPageTitle(pernikahan.ogTitlePrefix, "Budi & Ani")).toBe("The Wedding of Budi & Ani");
  });

  it("falls back to a neutral title while the title is empty", () => {
    expect(getPageTitle(pernikahan.ogTitlePrefix, "")).toBe(DEFAULT_PAGE_TITLE);
    expect(getPageTitle(pernikahan.ogTitlePrefix, "   ")).toBe(DEFAULT_PAGE_TITLE);
  });

  it("works for a category without a prefix", () => {
    expect(getPageTitle("", "Budi")).toBe("Budi");
  });
});

describe("getDemoPageTitle", () => {
  it("names the template", () => {
    expect(getDemoPageTitle("Elegan 01")).toBe("Demo Undangan — Elegan 01");
  });
});
