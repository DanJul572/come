import { describe, expect, it } from "vitest";
import { cardLabel, hasManyCategories } from "./catalog";

const elegan = { code: "elegan", label: "Elegan" };
const floral = { code: "floral", label: "Floral & Alam" };

describe("cardLabel", () => {
  it("shows the styles, main style first", () => {
    expect(cardLabel({ categoryLabel: "Pernikahan", styles: [elegan, floral] }, false)).toBe("Elegan · Floral & Alam");
  });

  it("puts the category in front when the catalog has more than one category", () => {
    expect(cardLabel({ categoryLabel: "Pernikahan", styles: [elegan] }, true)).toBe("Pernikahan · Elegan");
  });

  it("falls back to the category when a template has no style", () => {
    expect(cardLabel({ categoryLabel: "Pernikahan", styles: [] }, false)).toBe("Pernikahan");
  });
});

describe("hasManyCategories", () => {
  it("is true only with two or more categories", () => {
    expect(hasManyCategories([{ categoryCode: "pernikahan" }, { categoryCode: "pernikahan" }])).toBe(false);
    expect(hasManyCategories([{ categoryCode: "pernikahan" }, { categoryCode: "khitanan" }])).toBe(true);
    expect(hasManyCategories([])).toBe(false);
  });
});
