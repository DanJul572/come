import { describe, expect, it } from "vitest";
import {
  MUSIC_URL_HTTPS_MESSAGE,
  MUSIC_URL_INVALID_MESSAGE,
  createMusicSchema,
  getMusicUrlError,
  hasMp3Extension,
  listMusicQuerySchema,
  updateMusicSchema,
} from "./music";

function issuesOf(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return result.error?.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) ?? [];
}

describe("getMusicUrlError", () => {
  it("accepts a complete https URL, with or without .mp3 (rule 1)", () => {
    expect(getMusicUrlError("https://contoh.com/lagu.mp3")).toBeNull();
    expect(getMusicUrlError("https://files.contoh.com/download?id=123")).toBeNull();
  });

  it("refuses http and other protocols", () => {
    expect(getMusicUrlError("http://contoh.com/lagu.mp3")).toBe(MUSIC_URL_HTTPS_MESSAGE);
    expect(getMusicUrlError("ftp://contoh.com/lagu.mp3")).toBe(MUSIC_URL_HTTPS_MESSAGE);
    expect(getMusicUrlError("javascript:alert(1)")).toBe(MUSIC_URL_HTTPS_MESSAGE);
  });

  it("refuses text that is not a complete URL", () => {
    expect(getMusicUrlError("contoh.com/lagu.mp3")).toBe(MUSIC_URL_INVALID_MESSAGE);
    expect(getMusicUrlError("lagu.mp3")).toBe(MUSIC_URL_INVALID_MESSAGE);
  });
});

describe("hasMp3Extension", () => {
  it("looks at the path only, ignoring case and the query string", () => {
    expect(hasMp3Extension("https://contoh.com/Lagu.MP3")).toBe(true);
    expect(hasMp3Extension("https://contoh.com/lagu.mp3?v=2")).toBe(true);
    expect(hasMp3Extension("https://contoh.com/download?file=lagu.mp3")).toBe(false);
    expect(hasMp3Extension("bukan url")).toBe(false);
  });
});

describe("createMusicSchema", () => {
  it("trims title and URL", () => {
    expect(createMusicSchema.parse({ title: "  Canon in D ", url: " https://contoh.com/canon.mp3 " })).toEqual({
      title: "Canon in D",
      url: "https://contoh.com/canon.mp3",
    });
  });

  it("requires a title of at most 150 characters (rule 2)", () => {
    expect(issuesOf(createMusicSchema.safeParse({ title: "   ", url: "https://contoh.com/a.mp3" }))).toEqual([
      { path: "title", message: "Judul wajib diisi" },
    ]);
    expect(issuesOf(createMusicSchema.safeParse({ title: "a".repeat(151), url: "https://contoh.com/a.mp3" }))).toEqual(
      [{ path: "title", message: "Judul maksimal 150 karakter" }],
    );
  });

  it("refuses a URL without https:// or longer than 500 characters (rule 1)", () => {
    expect(issuesOf(createMusicSchema.safeParse({ title: "Lagu", url: "http://contoh.com/a.mp3" }))).toEqual([
      { path: "url", message: MUSIC_URL_HTTPS_MESSAGE },
    ]);
    const long = `https://contoh.com/${"a".repeat(480)}.mp3`;
    expect(issuesOf(createMusicSchema.safeParse({ title: "Lagu", url: long }))).toEqual([
      { path: "url", message: "Link maksimal 500 karakter" },
    ]);
    expect(issuesOf(createMusicSchema.safeParse({ title: "Lagu", url: "" }))).toEqual([
      { path: "url", message: "Link wajib diisi" },
    ]);
  });
});

describe("updateMusicSchema", () => {
  it("needs the whole record, including isActive", () => {
    const result = updateMusicSchema.safeParse({ title: "Lagu", url: "https://contoh.com/a.mp3" });
    expect(issuesOf(result)).toEqual([{ path: "isActive", message: "Status aktif harus true atau false" }]);
  });
});

describe("listMusicQuerySchema", () => {
  it("reads the optional active filter from the query string", () => {
    expect(listMusicQuerySchema.parse({})).toEqual({});
    expect(listMusicQuerySchema.parse({ active: "true" })).toEqual({ active: true });
    expect(listMusicQuerySchema.parse({ active: "false" })).toEqual({ active: false });
    expect(listMusicQuerySchema.safeParse({ active: "ya" }).success).toBe(false);
  });
});
