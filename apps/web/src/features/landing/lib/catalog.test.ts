import { describe, expect, it } from "vitest";
import {
  cardLabel,
  catalogHref,
  categoryOptions,
  filterCatalog,
  hasManyCategories,
  pickLandingTemplates,
  readCatalogFilter,
  styleOptions,
} from "./catalog";

const elegan = { code: "elegan", label: "Elegan" };
const minimalis = { code: "minimalis", label: "Minimalis" };
const floral = { code: "floral", label: "Floral & Alam" };

function entry(slug: string, options: { styles?: (typeof elegan)[]; isFeatured?: boolean; category?: string } = {}) {
  const category = options.category ?? "pernikahan";
  return {
    slug,
    categoryCode: category,
    categoryLabel: category === "pernikahan" ? "Pernikahan" : "Khitanan",
    styles: options.styles ?? [elegan],
    isFeatured: options.isFeatured ?? false,
  };
}

/** n templates named t1, t2, … */
function many(n: number, featured: number[] = []) {
  return Array.from({ length: n }, (_, index) => entry(`t${index + 1}`, { isFeatured: featured.includes(index + 1) }));
}

const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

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

describe("pickLandingTemplates (rule 9)", () => {
  it("shows a catalog of 8 or fewer whole, even when some are featured", () => {
    expect(pickLandingTemplates(many(8, [2]))).toEqual({ shown: many(8, [2]), hasMore: false });
    expect(pickLandingTemplates([])).toEqual({ shown: [], hasMore: false });
  });

  it("shows the featured templates of a bigger catalog, in catalog order", () => {
    const result = pickLandingTemplates(many(10, [9, 3]));
    expect(slugs(result.shown)).toEqual(["t3", "t9"]);
    expect(result.hasMore).toBe(true);
  });

  it("shows the first 8 when none is featured", () => {
    expect(slugs(pickLandingTemplates(many(10)).shown)).toEqual(["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"]);
  });

  it("never shows more than 8, even if more are featured", () => {
    expect(pickLandingTemplates(many(12, [1, 2, 3, 4, 5, 6, 7, 8, 9])).shown).toHaveLength(8);
  });
});

describe("styleOptions", () => {
  it("counts each style and follows the category's style order, not the catalog's", () => {
    const items = [entry("a", { styles: [floral, elegan] }), entry("b", { styles: [minimalis] }), entry("c")];
    expect(styleOptions(items)).toEqual([
      { code: "elegan", label: "Elegan", count: 2 },
      { code: "minimalis", label: "Minimalis", count: 1 },
      { code: "floral", label: "Floral & Alam", count: 1 },
    ]);
  });

  it("leaves out styles no template has", () => {
    expect(styleOptions([entry("a")]).map((option) => option.code)).toEqual(["elegan"]);
  });
});

describe("categoryOptions", () => {
  it("lists the categories in catalog order with counts", () => {
    const items = [entry("a"), entry("b", { category: "khitanan" }), entry("c")];
    expect(categoryOptions(items)).toEqual([
      { code: "pernikahan", label: "Pernikahan", count: 2 },
      { code: "khitanan", label: "Khitanan", count: 1 },
    ]);
  });
});

describe("readCatalogFilter and filterCatalog (rules 13–15)", () => {
  const items = [
    entry("a", { styles: [elegan, floral] }),
    entry("b", { styles: [minimalis] }),
    entry("k", { category: "khitanan", styles: [floral] }),
  ];

  it("filters by style and by category", () => {
    const byStyle = readCatalogFilter(items, { gaya: "floral" });
    expect(byStyle).toEqual({ category: null, style: "floral" });
    expect(slugs(filterCatalog(items, byStyle))).toEqual(["a", "k"]);

    const both = readCatalogFilter(items, { kategori: "pernikahan", gaya: "floral" });
    expect(slugs(filterCatalog(items, both))).toEqual(["a"]);
  });

  it("treats an unknown value, or one without templates, as every", () => {
    expect(readCatalogFilter(items, { gaya: "rustic", kategori: "aqiqah" })).toEqual({ category: null, style: null });
    // Minimalis exists, but not in Khitanan.
    expect(readCatalogFilter(items, { kategori: "khitanan", gaya: "minimalis" })).toEqual({
      category: "khitanan",
      style: null,
    });
    expect(readCatalogFilter(items, { gaya: "" })).toEqual({ category: null, style: null });
  });

  it("uses the first value of a repeated parameter", () => {
    expect(readCatalogFilter(items, { gaya: ["minimalis", "floral"] }).style).toBe("minimalis");
  });

  it("shows everything without a filter", () => {
    expect(slugs(filterCatalog(items, { category: null, style: null }))).toEqual(["a", "b", "k"]);
  });
});

describe("catalogHref", () => {
  it("builds /katalog with only the parameters that are set", () => {
    expect(catalogHref()).toBe("/katalog");
    expect(catalogHref({ style: "floral" })).toBe("/katalog?gaya=floral");
    expect(catalogHref({ category: "pernikahan", style: null })).toBe("/katalog?kategori=pernikahan");
    expect(catalogHref({ category: "pernikahan", style: "floral" })).toBe("/katalog?kategori=pernikahan&gaya=floral");
  });
});
