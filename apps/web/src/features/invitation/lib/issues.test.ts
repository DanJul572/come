import { describe, expect, it } from "vitest";
import { describeFieldPath, groupIssues } from "./issues";

describe("describeFieldPath", () => {
  it("drops the section and writes keys as words", () => {
    expect(describeFieldPath("mempelai.wanita.namaLengkap")).toBe("wanita › nama lengkap");
    expect(describeFieldPath("cover.tanggalUtama")).toBe("tanggal utama");
  });

  it("numbers list items from 1", () => {
    expect(describeFieldPath("acara.items.0.alamat")).toBe("acara 1 › alamat");
    expect(describeFieldPath("love_story.items.2.judul")).toBe("love story 3 › judul");
    expect(describeFieldPath("galeri.foto.1")).toBe("foto 2");
  });

  it("is empty for a problem with the section itself", () => {
    expect(describeFieldPath("countdown.enabled")).toBe("");
    expect(describeFieldPath("galeri.foto")).toBe("foto");
  });
});

describe("groupIssues", () => {
  const sections = [
    { key: "cover", label: "Cover" },
    { key: "mempelai", label: "Mempelai" },
  ];

  it("groups per section in form order, settings last", () => {
    const groups = groupIssues(
      [
        { path: "endsAt", message: "Tanggal berakhir wajib diisi" },
        { path: "mempelai.pria.namaLengkap", section: "mempelai", message: "Wajib diisi" },
        { path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" },
      ],
      sections,
    );

    expect(groups).toEqual([
      { key: "cover", label: "Cover", items: [{ field: "tanggal utama", message: "Wajib diisi" }] },
      { key: "mempelai", label: "Mempelai", items: [{ field: "pria › nama lengkap", message: "Wajib diisi" }] },
      {
        key: "pengaturan",
        label: "Pengaturan",
        items: [{ field: "Tanggal berakhir", message: "Tanggal berakhir wajib diisi" }],
      },
    ]);
  });
});
