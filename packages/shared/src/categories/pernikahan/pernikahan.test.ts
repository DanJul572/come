import { describe, expect, expectTypeOf, it } from "vitest";
import { createDefaultContent, validateContent } from "../validate";
import { pernikahan } from "./index";
import type { PernikahanContent } from "./sections";
import { COUNTDOWN_NEEDS_EVENT_MESSAGE } from "./summary";

const IMAGE = { mediaId: "0193a5b0-7c1e-7000-8000-000000000001", url: "/uploads/2026/12/foto.webp" };

/** A deep copy of the default content, to be modified by each test. */
function draft(): PernikahanContent {
  return createDefaultContent(pernikahan);
}

/** Content that passes FULL validation, to be broken by each test. */
function complete(): PernikahanContent {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.data.foto = [IMAGE];
  return content;
}

function issuesOf(content: unknown, mode: "draft" | "full") {
  const result = validateContent(pernikahan, content, mode);
  return result.success ? [] : result.issues;
}

function paths(content: unknown, mode: "draft" | "full") {
  return issuesOf(content, mode).map((issue) => issue.path);
}

describe("definition", () => {
  it("has the 13 sections in form order", () => {
    expect(pernikahan.sections.map((section) => section.key)).toEqual([
      "cover",
      "pembuka",
      "mempelai",
      "acara",
      "countdown",
      "galeri",
      "video",
      "love_story",
      "rsvp",
      "ucapan",
      "amplop",
      "live_streaming",
      "penutup",
    ]);
  });

  it("makes only cover and mempelai required", () => {
    const required = pernikahan.sections.filter((section) => section.required).map((section) => section.key);
    expect(required).toEqual(["cover", "mempelai"]);
  });

  it("disables video, love story and live streaming by default", () => {
    const disabled = pernikahan.sections.filter((section) => !section.defaultEnabled).map((section) => section.key);
    expect(disabled).toEqual(["video", "love_story", "live_streaming"]);
  });

  it("infers exact content types from the schemas", () => {
    expectTypeOf<PernikahanContent["acara"]["data"]["items"][number]["zonaWaktu"]>().toEqualTypeOf<
      "WIB" | "WITA" | "WIT"
    >();
    expectTypeOf<PernikahanContent["cover"]["data"]["foto"]>().toEqualTypeOf<{ mediaId: string; url: string } | null>();
    expectTypeOf<PernikahanContent["mempelai"]["data"]["pria"]["namaPanggilan"]>().toEqualTypeOf<string>();
  });
});

describe("draft validation", () => {
  it("accepts the default content with every required field still empty", () => {
    expect(paths(draft(), "draft")).toEqual([]);
  });

  it("still checks maximum lengths and formats", () => {
    const content = draft();
    content.mempelai.data.pria.namaPanggilan = "x".repeat(31);
    content.acara.data.items[0]!.jamMulai = "25:00";
    content.acara.data.items[0]!.linkMaps = "https://example.com/maps";
    content.mempelai.data.wanita.instagram = "@ani";
    expect(paths(content, "draft")).toEqual([
      "mempelai.pria.namaPanggilan",
      "mempelai.wanita.instagram",
      "acara.items.0.jamMulai",
      "acara.items.0.linkMaps",
    ]);
  });

  it("still checks the maximum number of items", () => {
    const content = draft();
    content.acara.data.items = Array.from({ length: 6 }, () => structuredClone(content.acara.data.items[0]!));
    expect(issuesOf(content, "draft")).toEqual([{ path: "acara.items", section: "acara", message: "Maksimal 5 acara" }]);
  });

  it("rejects disabling a required section", () => {
    const content = draft();
    content.cover.enabled = false;
    expect(issuesOf(content, "draft")).toEqual([
      { path: "cover.enabled", section: "cover", message: "Section ini wajib aktif" },
    ]);
  });

  it("reports a missing or malformed section", () => {
    const { video: _video, ...withoutVideo } = draft();
    expect(paths(withoutVideo, "draft")).toEqual(["video.enabled"]);
    expect(paths(null, "draft")).toHaveLength(13);
  });

  it("returns trimmed text and drops unknown keys and sections", () => {
    const content = { ...draft(), bonus: { enabled: true, data: {} } };
    content.penutup.data.teks = "  Terima kasih  ";
    (content.rsvp.data as Record<string, unknown>)["extra"] = "x";

    const result = validateContent(pernikahan, content, "draft");
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.content.penutup.data.teks).toBe("Terima kasih");
    expect(result.content.rsvp.data).toEqual({ teksPengantar: "" });
    expect(result.content).not.toHaveProperty("bonus");
  });
});

describe("full validation", () => {
  it("accepts complete content", () => {
    expect(paths(complete(), "full")).toEqual([]);
  });

  it("lists every missing required field of the enabled sections, with its section", () => {
    const issues = issuesOf(draft(), "full");
    expect(issues).toContainEqual({ path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" });
    expect(issues).toContainEqual({ path: "mempelai.pria.namaLengkap", section: "mempelai", message: "Wajib diisi" });
    expect(issues).toContainEqual({ path: "acara.items.0.alamat", section: "acara", message: "Wajib diisi" });
    expect(issues).toContainEqual({ path: "galeri.foto", section: "galeri", message: "Minimal 1 foto" });
    // Disabled by default, so not checked for missing data:
    expect(issues.map((issue) => issue.section)).not.toContain("video");
  });

  it("checks a section only when it is enabled", () => {
    const content = complete();
    content.video = { enabled: false, data: { urlYoutube: "" } };
    expect(paths(content, "full")).toEqual([]);

    content.video.enabled = true;
    expect(paths(content, "full")).toEqual(["video.urlYoutube"]);
  });

  it("requires at least one of rekening, QRIS or gift address in amplop", () => {
    const content = complete();
    content.amplop.data.rekening = [];
    expect(issuesOf(content, "full")).toEqual([
      { path: "amplop", section: "amplop", message: "Isi minimal satu: rekening, QRIS, atau alamat kado" },
    ]);

    content.amplop.data.qris = IMAGE;
    expect(paths(content, "full")).toEqual([]);
  });

  it("validates the gift address only when it is filled in", () => {
    const content = complete();
    content.amplop.data.alamatKado = { penerima: "", alamat: "Jl. Mawar 1", telepon: "" };
    expect(paths(content, "full")).toEqual(["amplop.alamatKado.penerima"]);
  });

  it("accepts the supported YouTube and Google Maps link formats", () => {
    const content = complete();
    content.video.enabled = true;
    for (const url of [
      "https://www.youtube.com/watch?v=abc123",
      "https://youtu.be/abc123",
      "https://youtube.com/shorts/abc123",
    ]) {
      content.video.data.urlYoutube = url;
      expect(paths(content, "full"), url).toEqual([]);
    }
    for (const url of [
      "https://maps.app.goo.gl/AbCd123",
      "https://goo.gl/maps/AbCd123",
      "https://www.google.com/maps/place/Jakarta",
    ]) {
      content.acara.data.items[0]!.linkMaps = url;
      expect(paths(content, "full"), url).toEqual([]);
    }
  });

  it("rejects links that are not http(s) or not from the expected site", () => {
    const content = complete();
    content.video.enabled = true;
    content.video.data.urlYoutube = "https://vimeo.com/123";
    content.live_streaming = {
      enabled: true,
      data: { items: [{ platform: "ZOOM", url: "javascript:alert(1)", keterangan: "" }] },
    };
    expect(paths(content, "full")).toEqual(["video.urlYoutube", "live_streaming.items.0.url"]);
  });

  it("rejects images that do not point to our uploads", () => {
    const content = complete();
    content.cover.data.foto = { mediaId: IMAGE.mediaId, url: "https://situs-lain.example/foto.jpg" };
    expect(paths(content, "full")).toEqual(["cover.foto.url"]);
  });

  it("finds only the empty gallery in the demo content (no media exists yet)", () => {
    expect(paths(pernikahan.demoContent, "full")).toEqual(["galeri.foto"]);
  });
});

describe("countdown rule", () => {
  it.each(["draft", "full"] as const)("rejects countdown without an enabled acara (%s)", (mode) => {
    const content = complete();
    content.acara.enabled = false;
    expect(issuesOf(content, mode)).toEqual([
      { path: "countdown.enabled", section: "countdown", message: COUNTDOWN_NEEDS_EVENT_MESSAGE },
    ]);
  });

  it("rejects countdown when acara has no item", () => {
    const content = draft();
    content.acara.data.items = [];
    expect(paths(content, "draft")).toEqual(["countdown.enabled"]);
  });

  it("allows acara without countdown", () => {
    const content = draft();
    content.acara.enabled = false;
    content.countdown.enabled = false;
    expect(paths(content, "draft")).toEqual([]);
  });
});

describe("summary", () => {
  it("builds the title from the nicknames", () => {
    const content = draft();
    expect(pernikahan.getTitle(content)).toBe("");
    content.mempelai.data.pria.namaPanggilan = "Budi";
    expect(pernikahan.getTitle(content)).toBe("Budi");
    content.mempelai.data.wanita.namaPanggilan = "Ani";
    expect(pernikahan.getTitle(content)).toBe("Budi & Ani");
  });

  it("uses the cover date as the event date", () => {
    const content = draft();
    expect(pernikahan.getEventDate(content)).toBeNull();
    content.cover.data.tanggalUtama = "2026-12-12";
    expect(pernikahan.getEventDate(content)).toBe("2026-12-12");
  });

  it("puts the formatted date in the link preview description", () => {
    const content = draft();
    expect(pernikahan.getOgDescription(content)).toBe("Kami mengundang Anda untuk hadir di hari bahagia kami.");
    content.cover.data.tanggalUtama = "2026-12-12";
    expect(pernikahan.getOgDescription(content)).toBe(
      "Sabtu, 12 Desember 2026 · Kami mengundang Anda untuk hadir di hari bahagia kami.",
    );
  });

  it("uses the cover photo as the link preview image, or null", () => {
    const content = draft();
    expect(pernikahan.getOgImage(content)).toBeNull();
    content.cover.data.foto = IMAGE;
    expect(pernikahan.getOgImage(content)).toEqual(IMAGE);
  });
});

describe("starter content", () => {
  const images = Object.fromEntries(
    pernikahan.starter!.imageKeys.map((key, i) => [key, { ...IMAGE, mediaId: IMAGE.mediaId.slice(0, -2) + String(i).padStart(2, "0") }]),
  );
  const starter = () => pernikahan.starter!.build(images);

  it("only asks for the couple's names and the dates before publishing", () => {
    expect(paths(starter(), "full")).toEqual([
      "cover.tanggalUtama",
      "mempelai.pria.namaLengkap",
      "mempelai.pria.namaPanggilan",
      "mempelai.wanita.namaLengkap",
      "mempelai.wanita.namaPanggilan",
      "acara.items.0.tanggal",
      "acara.items.1.tanggal",
    ]);
  });

  it("passes full validation once the names and dates are filled in", () => {
    const content = starter();
    content.cover.data.tanggalUtama = "2027-06-12";
    content.acara.data.items.forEach((item) => (item.tanggal = "2027-06-12"));
    Object.assign(content.mempelai.data.pria, { namaLengkap: "Budi Santoso", namaPanggilan: "Budi" });
    Object.assign(content.mempelai.data.wanita, { namaLengkap: "Ani Lestari", namaPanggilan: "Ani" });
    expect(paths(content, "full")).toEqual([]);
    expect(pernikahan.getTitle(content)).toBe("Budi & Ani");
  });

  it("marks money examples as examples, with no real-looking number", () => {
    for (const account of starter().amplop.data.rekening) {
      expect(account.namaBank).toContain("Contoh");
      expect(account.atasNama).toContain("Contoh");
      expect(account.nomor).toMatch(/^[0\s]+$/);
    }
  });

  it("refuses to build without one of its images", () => {
    const { sampul: _missing, ...rest } = images;
    expect(() => pernikahan.starter!.build(rest)).toThrow(/sampul/);
  });
});
