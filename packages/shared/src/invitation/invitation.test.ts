import { describe, expect, it } from "vitest";
import { endOfDayWib, toWibDate, todayWib } from "./ends-at";
import { RESERVED_SLUGS, getSlugFormatError, slugField, suggestSlug } from "./slug";
import { getContentValidationMode, getEffectiveStatus } from "./status";

describe("getEffectiveStatus", () => {
  const now = new Date("2026-12-10T05:00:00Z");

  it("maps DRAFT and INACTIVE directly, whatever ends_at is", () => {
    expect(getEffectiveStatus({ status: "DRAFT", endsAt: "2020-01-01T00:00:00Z" }, now)).toBe("DRAF");
    expect(getEffectiveStatus({ status: "INACTIVE", endsAt: "2099-01-01T00:00:00Z" }, now)).toBe("NONAKTIF");
  });

  it("is AKTIF until ends_at and BERAKHIR after it", () => {
    const endsAt = new Date("2026-12-10T05:00:00Z");
    expect(getEffectiveStatus({ status: "ACTIVE", endsAt }, now)).toBe("AKTIF");
    expect(getEffectiveStatus({ status: "ACTIVE", endsAt }, new Date(endsAt.getTime() + 1))).toBe("BERAKHIR");
  });

  it("treats an ACTIVE invitation without ends_at as AKTIF", () => {
    expect(getEffectiveStatus({ status: "ACTIVE", endsAt: null }, now)).toBe("AKTIF");
  });
});

describe("getContentValidationMode", () => {
  it("is full for AKTIF and BERAKHIR, draft for DRAF and NONAKTIF (rule 8)", () => {
    expect(getContentValidationMode("AKTIF")).toBe("full");
    expect(getContentValidationMode("BERAKHIR")).toBe("full");
    expect(getContentValidationMode("DRAF")).toBe("draft");
    expect(getContentValidationMode("NONAKTIF")).toBe("draft");
  });
});

describe("slug", () => {
  it("accepts lower-case letters, digits and inner hyphens", () => {
    for (const slug of ["abc", "budi-ani", "budi-ani-2026", "a--b", "x".repeat(50)]) {
      expect(getSlugFormatError(slug), slug).toBeNull();
    }
  });

  it.each([
    ["", "Slug wajib diisi"],
    ["ab", "Slug minimal 3 karakter"],
    ["x".repeat(51), "Slug maksimal 50 karakter"],
    ["-budi", "Slug hanya boleh huruf kecil, angka, dan tanda -, dan tidak boleh diawali atau diakhiri -"],
    ["budi-", "Slug hanya boleh huruf kecil, angka, dan tanda -, dan tidak boleh diawali atau diakhiri -"],
    ["budi ani", "Slug hanya boleh huruf kecil, angka, dan tanda -, dan tidak boleh diawali atau diakhiri -"],
    ["budi_ani", "Slug hanya boleh huruf kecil, angka, dan tanda -, dan tidak boleh diawali atau diakhiri -"],
    ["admin", "Slug ini dipakai oleh sistem, pilih slug lain"],
    ["preview", "Slug ini dipakai oleh sistem, pilih slug lain"],
  ])("rejects %j", (slug, message) => {
    expect(getSlugFormatError(slug)).toBe(message);
  });

  it("rejects every reserved slug that matches the format", () => {
    for (const slug of RESERVED_SLUGS) expect(getSlugFormatError(slug), slug).not.toBeNull();
  });

  it("trims and lower-cases before checking", () => {
    expect(slugField.parse("  Budi-Ani ")).toBe("budi-ani");
    expect(slugField.safeParse("ADMIN").success).toBe(false);
  });

  it("suggests a slug from the title", () => {
    expect(suggestSlug("Budi & Ani")).toBe("budi-ani");
    expect(suggestSlug("  Rénata  &  Ádi!  ")).toBe("renata-adi");
    expect(suggestSlug("")).toBe("");
    expect(suggestSlug("A")).toBe("");
    expect(suggestSlug("Admin")).toBe("");
    expect(suggestSlug("x".repeat(49) + " yz")).toBe("x".repeat(49));
  });
});

describe("ends_at in WIB", () => {
  it("ends a day at 23:59:59 WIB", () => {
    expect(endOfDayWib("2026-12-31").toISOString()).toBe("2026-12-31T16:59:59.000Z");
  });

  it("gives the WIB calendar day of a moment", () => {
    expect(toWibDate("2026-12-31T16:59:59.000Z")).toBe("2026-12-31");
    expect(toWibDate("2026-12-31T17:00:00.000Z")).toBe("2027-01-01");
    expect(toWibDate(endOfDayWib("2027-02-28"))).toBe("2027-02-28");
  });

  it("knows today in WIB, also just after midnight WIB", () => {
    expect(todayWib(new Date("2026-12-09T17:30:00Z"))).toBe("2026-12-10");
  });
});
