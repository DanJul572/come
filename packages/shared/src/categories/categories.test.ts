import { describe, expect, it } from "vitest";
import { collectMediaIds } from "../media/collect";
import { waMessageField } from "../whatsapp/variables";
import { categories, createDefaultContent, getCategory, isCategoryCode, pernikahan, pickEnabledSections, validateContent } from "./index";

/**
 * Contract checks that run for EVERY category in the registry, so a newly added
 * category is tested automatically without writing new tests.
 */
describe.each(categories.map((category) => [category.code, category] as const))("category %s", (_code, category) => {
  it("has a lower-case code", () => {
    expect(category.code).toMatch(/^[a-z0-9_-]+$/);
  });

  it("has unique section keys", () => {
    const keys = category.sections.map((section) => section.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(0);
  });

  it("enables every required section by default", () => {
    for (const section of category.sections.filter((s) => s.required)) {
      expect(section.defaultEnabled, section.key).toBe(true);
    }
  });

  it("has default data that passes the draft schema", () => {
    for (const section of category.sections) {
      expect(section.draftSchema.safeParse(section.defaultData).success, section.key).toBe(true);
    }
  });

  it("creates default content that can be saved as a draft", () => {
    expect(validateContent(category, createDefaultContent(category), "draft")).toMatchObject({ success: true });
  });

  it("has demo content that can be saved as a draft", () => {
    expect(validateContent(category, category.demoContent, "draft")).toMatchObject({ success: true });
  });

  it("has a default WhatsApp message that passes the message rules", () => {
    expect(waMessageField.safeParse(category.defaultWaMessage).success).toBe(true);
  });

  it("has starter content that can be saved as a draft and uses every example image", () => {
    const starter = category.starter;
    if (!starter) return;
    expect(new Set(starter.imageKeys).size).toBe(starter.imageKeys.length);
    expect(starter.ogImageKeys.every((key) => starter.imageKeys.includes(key))).toBe(true);
    const images = Object.fromEntries(
      starter.imageKeys.map((key, i) => [key, { mediaId: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, url: `/uploads/x/${key}.webp` }]),
    );
    const content = starter.build(images);
    expect(validateContent(category, content, "draft")).toMatchObject({ success: true });
    expect(new Set(collectMediaIds(content))).toEqual(new Set(Object.values(images).map((image) => image.mediaId)));
  });
});

describe("registry", () => {
  it("finds a category by code", () => {
    expect(getCategory("pernikahan")?.label).toBe("Pernikahan");
    expect(getCategory("tidak-ada")).toBeUndefined();
    expect(isCategoryCode("pernikahan")).toBe(true);
    expect(isCategoryCode("tidak-ada")).toBe(false);
  });

  it("has unique category codes", () => {
    const codes = categories.map((category) => category.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("createDefaultContent", () => {
  it("returns a copy that does not share objects with the section defaults", () => {
    const category = getCategory("pernikahan")!;
    const content = createDefaultContent(category) as Record<string, { data: { items: unknown[] } }>;
    content["acara"]!.data.items.push({});
    expect(createDefaultContent(category)).not.toEqual(content);
  });
});

describe("pickEnabledSections", () => {
  it("keeps the data of enabled sections and leaves disabled sections out", () => {
    const view = pickEnabledSections(pernikahan.demoContent);

    expect(view.cover).toEqual(pernikahan.demoContent.cover.data);
    expect(view.countdown).toEqual({});
    expect("video" in view).toBe(false); // disabled in the demo content
    expect("live_streaming" in view).toBe(false);
  });
});
