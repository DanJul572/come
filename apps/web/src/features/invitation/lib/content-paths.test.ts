import { describe, expect, it } from "vitest";
import { contentIssuesOf, indexIssues, sameIssues, sectionOf, toIssuePath } from "./content-paths";

describe("toIssuePath", () => {
  it("drops the data level after the section", () => {
    expect(toIssuePath("acara.data.items.0.alamat")).toBe("acara.items.0.alamat");
    expect(toIssuePath("mempelai.data.pria.namaLengkap")).toBe("mempelai.pria.namaLengkap");
    expect(toIssuePath("galeri.data")).toBe("galeri");
  });

  it("keeps paths without a data level, and a field that is itself named data", () => {
    expect(toIssuePath("cover.enabled")).toBe("cover.enabled");
    expect(toIssuePath("x.data.data")).toBe("x.data");
  });
});

describe("sectionOf", () => {
  it("is the first segment", () => {
    expect(sectionOf("love_story.items.1.judul")).toBe("love_story");
    expect(sectionOf("amplop")).toBe("amplop");
  });
});

describe("contentIssuesOf", () => {
  it("keeps only details that belong to a section", () => {
    expect(
      contentIssuesOf([
        { path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" },
        { path: "endsAt", message: "Wajib diisi" },
      ]),
    ).toEqual([{ path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" }]);
  });
});

describe("indexIssues", () => {
  const issues = [
    { path: "acara.items.0.alamat", section: "acara", message: "Wajib diisi" },
    { path: "acara.items.0.alamat", section: "acara", message: "Maksimal 300 karakter" },
    { path: "amplop", section: "amplop", message: "Isi minimal satu" },
    { path: "countdown.enabled", section: "countdown", message: "Countdown butuh acara" },
  ];
  const indexed = indexIssues(issues);

  it("keeps the first message of each path", () => {
    expect(indexed.byPath.get("acara.items.0.alamat")).toBe("Wajib diisi");
  });

  it("counts every issue of a section", () => {
    expect(indexed.countBySection.get("acara")).toBe(2);
    expect(indexed.countBySection.get("cover")).toBeUndefined();
  });

  it("collects problems about a whole section", () => {
    expect(indexed.sectionMessages.get("amplop")).toEqual(["Isi minimal satu"]);
    expect(indexed.sectionMessages.get("countdown")).toEqual(["Countdown butuh acara"]);
    expect(indexed.sectionMessages.has("acara")).toBe(false);
  });
});

describe("sameIssues", () => {
  const issue = { path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" };

  it("compares paths and messages in order", () => {
    expect(sameIssues([issue], [{ ...issue }])).toBe(true);
    expect(sameIssues([issue], [{ ...issue, message: "Format tanggal tidak valid" }])).toBe(false);
    expect(sameIssues([issue], [])).toBe(false);
  });
});
