import { describe, expect, it } from "vitest";
import {
  getTemplateAssetUrl,
  getTemplateMeta,
  getTemplateStyles,
  getTemplatesOfCategory,
  isTemplateSlug,
  templates,
} from "./registry";
import type { TemplateMeta } from "./types";
import { checkTemplateMeta } from "./validate";

/**
 * Contract checks that run for EVERY template in the registry, so a newly added
 * template is tested automatically (acceptance criterion §10, third item).
 */
describe.each(templates.map((template) => [template.slug, template] as const))("template %s", (_slug, template) => {
  it("follows the template rules (slug, every section once, cover first)", () => {
    expect(checkTemplateMeta(template)).toEqual([]);
  });

  it("has a name", () => {
    expect(template.name.trim()).not.toBe("");
  });
});

describe("registry", () => {
  it("has unique slugs", () => {
    const slugs = templates.map((template) => template.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("finds a template by slug and by category", () => {
    expect(getTemplateMeta("elegan-01")?.categoryCode).toBe("pernikahan");
    expect(getTemplateMeta("tidak-ada")).toBeUndefined();
    expect(isTemplateSlug("elegan-01")).toBe(true);
    expect(isTemplateSlug("tidak-ada")).toBe(false);
    expect(getTemplatesOfCategory("pernikahan").map((template) => template.slug)).toContain("elegan-01");
    expect(getTemplatesOfCategory("tidak-ada")).toEqual([]);
  });

  it("gives the styles of a template with labels, main style first", () => {
    expect(getTemplateStyles("elegan-01")).toEqual([
      { code: "elegan", label: "Elegan" },
      { code: "floral", label: "Floral & Alam" },
    ]);
    expect(getTemplateStyles("tidak-ada")).toEqual([]);
  });

  it("builds asset URLs from the slug", () => {
    expect(getTemplateAssetUrl("elegan-01", "thumbnail")).toBe("/templates/elegan-01/thumbnail.jpg");
    expect(getTemplateAssetUrl("elegan-01", "ogDefault")).toBe("/templates/elegan-01/og-default.jpg");
  });
});

describe("checkTemplateMeta", () => {
  // Cast: these broken orders are exactly what the type of sectionOrder would reject,
  // the test proves the runtime check catches them too (e.g. in a JS file or with `as`).
  const valid = getTemplateMeta("elegan-01")!;
  const withOrder = (sectionOrder: string[]) => ({ ...valid, sectionOrder }) as unknown as TemplateMeta;
  const [, ...rest] = valid.sectionOrder;

  it("accepts a complete order that starts with cover", () => {
    expect(checkTemplateMeta(valid)).toEqual([]);
  });

  it("rejects an order with a missing section", () => {
    const order = valid.sectionOrder.filter((key) => key !== "galeri");
    expect(checkTemplateMeta(withOrder(order))).toEqual(["sectionOrder is missing: galeri"]);
  });

  it("rejects a duplicate section", () => {
    expect(checkTemplateMeta(withOrder([...valid.sectionOrder, "acara"]))).toEqual([
      "sectionOrder has duplicates: acara",
    ]);
  });

  it("rejects an unknown section", () => {
    expect(checkTemplateMeta(withOrder([...valid.sectionOrder, "buku_tamu"]))).toEqual([
      "sectionOrder has unknown sections: buku_tamu",
    ]);
  });

  it("rejects an order that does not start with cover", () => {
    expect(checkTemplateMeta(withOrder([...rest, "cover"]))).toEqual([`sectionOrder must start with "cover"`]);
  });

  // Same reason for the cast: the type of `styles` rejects these, the runtime check must too.
  const withStyles = (styles: string[]) => ({ ...valid, styles }) as unknown as TemplateMeta;

  it("rejects a template without styles or with more than 3", () => {
    expect(checkTemplateMeta(withStyles([]))).toEqual(["styles must have 1 to 3 entries"]);
    expect(checkTemplateMeta(withStyles(["elegan", "minimalis", "floral", "ilustrasi"]))).toEqual([
      "styles must have 1 to 3 entries",
    ]);
  });

  it("rejects an unknown or duplicate style", () => {
    expect(checkTemplateMeta(withStyles(["elegan", "rustic"]))).toEqual(["styles has unknown styles: rustic"]);
    expect(checkTemplateMeta(withStyles(["elegan", "elegan"]))).toEqual(["styles has duplicates: elegan"]);
  });

  it("rejects an unknown category and a badly formed slug", () => {
    const broken = { ...valid, slug: "Elegan 01", categoryCode: "khitanan" } as unknown as TemplateMeta;
    expect(checkTemplateMeta(broken)).toEqual([
      `slug "Elegan 01" must be lower-case words joined by "-"`,
      `category "khitanan" does not exist`,
    ]);
  });
});
