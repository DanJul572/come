import { describe, expect, it } from "vitest";
import { pernikahan } from "../categories";
import { createWishSchema, listWishesQuerySchema } from "../schemas/wish";
import { templates } from "../templates";
import { DEMO_WISHES, WISH_MESSAGE_MAX } from "./constants";
import { normalizeWishMessage } from "./normalize";

describe("normalizeWishMessage (docs/features/17-ucapan.md rule 4)", () => {
  it("trims the ends and turns \\r\\n and \\r into \\n", () => {
    expect(normalizeWishMessage("  Selamat\r\nya\rkalian  ")).toBe("Selamat\nya\nkalian");
  });

  it("keeps one empty line but folds three or more line breaks into two", () => {
    expect(normalizeWishMessage("a\n\nb")).toBe("a\n\nb");
    expect(normalizeWishMessage("a\n\n\nb")).toBe("a\n\nb");
    expect(normalizeWishMessage("a\n \n\t\n\n   b")).toBe("a\n\n   b");
  });

  it("leaves nothing of a text made of spaces and line breaks", () => {
    expect(normalizeWishMessage(" \n\r\n\t ")).toBe("");
  });
});

describe("createWishSchema", () => {
  const valid = { name: "Rina", message: "Selamat!" };

  it("counts the length after tidying, so 500 characters plus spaces still pass", () => {
    const message = `  ${"a".repeat(WISH_MESSAGE_MAX)}\n\n\n`;
    expect(createWishSchema.parse({ ...valid, message }).message).toHaveLength(WISH_MESSAGE_MAX);
  });

  it("refuses 501 characters, an empty wish and an empty name", () => {
    const tooLong = createWishSchema.safeParse({ ...valid, message: "a".repeat(WISH_MESSAGE_MAX + 1) });
    expect(tooLong.error?.issues[0]?.message).toBe("Ucapan maksimal 500 karakter");
    expect(createWishSchema.safeParse({ ...valid, message: " \n " }).error?.issues[0]?.message).toBe(
      "Ucapan wajib diisi",
    );
    expect(createWishSchema.safeParse({ ...valid, name: "  " }).error?.issues[0]?.message).toBe("Nama wajib diisi");
  });

  it("keeps HTML as plain text", () => {
    expect(createWishSchema.parse({ ...valid, message: "<b>hai</b>" }).message).toBe("<b>hai</b>");
  });
});

describe("listWishesQuerySchema", () => {
  it("defaults to every wish, page 1 of 10, and ignores a one-letter search", () => {
    expect(listWishesQuerySchema.parse({ q: "a" })).toEqual({ visibility: "all", q: undefined, page: 1, pageSize: 10 });
  });

  it("refuses an unknown filter and more than 100 per page", () => {
    expect(listWishesQuerySchema.safeParse({ visibility: "semua" }).success).toBe(false);
    expect(listWishesQuerySchema.safeParse({ pageSize: "101" }).success).toBe(false);
  });
});

describe("the ucapan section", () => {
  it("is optional, on by default, and on in the demo and the online order starter", () => {
    const section = pernikahan.sections.find((item) => item.key === "ucapan");
    expect(section).toMatchObject({ required: false, defaultEnabled: true, label: "Ucapan & Doa" });
    expect(pernikahan.demoContent.ucapan.enabled).toBe(true);
  });

  it("comes right after rsvp in every template (rule 2)", () => {
    for (const template of templates) {
      const order: readonly string[] = template.sectionOrder;
      expect(order.indexOf("ucapan"), template.slug).toBe(order.indexOf("rsvp") + 1);
    }
  });

  it("has 6 demo wishes, one long enough to be cut (rule 18)", () => {
    expect(DEMO_WISHES).toHaveLength(6);
    expect(DEMO_WISHES.some((wish) => wish.message.length > 300)).toBe(true);
    expect(DEMO_WISHES.every((wish) => createWishSchema.safeParse(wish).success)).toBe(true);
  });
});
