import { describe, expect, it } from "vitest";
import { createDefaultContent, pernikahan } from "../categories";
import { collectImages, collectMediaIds, rewriteImageUrls } from "./collect";

const img = (n: number) => ({ mediaId: `00000000-0000-4000-8000-00000000000${n}`, url: `/uploads/2026/12/${n}.webp` });

function contentWithImages() {
  const content = structuredClone(createDefaultContent(pernikahan));
  content.cover.data.foto = img(1);
  content.mempelai.data.pria.foto = img(2);
  content.galeri.data.foto = [img(3), img(4), img(3)];
  content.galeri.enabled = false;
  return content;
}

describe("collectImages", () => {
  it("finds every image with the path the form uses, also in disabled sections", () => {
    expect(collectImages(contentWithImages()).map(({ path, section }) => [path, section])).toEqual([
      ["cover.foto", "cover"],
      ["mempelai.pria.foto", "mempelai"],
      ["galeri.foto.0", "galeri"],
      ["galeri.foto.1", "galeri"],
      ["galeri.foto.2", "galeri"],
    ]);
  });

  it("finds nothing in default content or in values that are not content", () => {
    expect(collectImages(createDefaultContent(pernikahan))).toEqual([]);
    expect(collectImages(null)).toEqual([]);
    expect(collectImages([img(1)])).toEqual([]);
  });

  it("lists each media id once", () => {
    expect(collectMediaIds(contentWithImages())).toEqual([img(1), img(2), img(3), img(4)].map((i) => i.mediaId));
  });
});

describe("rewriteImageUrls", () => {
  it("replaces every url and leaves the rest untouched", () => {
    const content = contentWithImages();
    const rewritten = rewriteImageUrls(content, (id) => `/uploads/x/${id.slice(-1)}.webp`);
    expect(rewritten.galeri.data.foto.map((f) => f.url)).toEqual(["/uploads/x/3.webp", "/uploads/x/4.webp", "/uploads/x/3.webp"]);
    expect(rewritten.cover.data.tanggalUtama).toBe(content.cover.data.tanggalUtama);
    expect(content.cover.data.foto?.url).toBe("/uploads/2026/12/1.webp"); // input not changed
  });
});
