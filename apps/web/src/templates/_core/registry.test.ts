import { TEMPLATE_ASSET_FILES, templates } from "@come/shared";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { templateLoaders } from "./registry";
import type { TemplateModule } from "./types";

const publicDir = fileURLToPath(new URL("../../../public/", import.meta.url));

/** Width and height of a JPEG, read from its SOF marker (no image library needed). */
function jpegSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`${file} is not a JPEG`);
  let offset = 2;
  while (offset < bytes.length) {
    const marker = bytes[offset + 1]!;
    const length = bytes.readUInt16BE(offset + 2);
    // SOF0–SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error(`${file}: no frame size found`);
}

describe("template registry (web)", () => {
  it("has exactly one loader for every template in @come/shared", () => {
    expect(Object.keys(templateLoaders).sort()).toEqual(templates.map((template) => template.slug).sort());
  });

  it("requires a component for every section of the category (checked by tsc)", () => {
    type PernikahanSections = TemplateModule<"pernikahan">["sections"];
    const withoutPenutup = {} as Omit<PernikahanSections, "penutup">;
    // @ts-expect-error -- "penutup" is missing: `pnpm typecheck` (and so the build) fails
    const sections: PernikahanSections = withoutPenutup;
    expect(sections).toBeDefined();
  });
});

describe.each(templates.map((template) => [template.slug] as const))("assets of %s", (slug) => {
  const dir = `${publicDir}templates/${slug}/`;

  it("has a 600×800 JPEG thumbnail", () => {
    const file = dir + TEMPLATE_ASSET_FILES.thumbnail;
    expect(existsSync(file), file).toBe(true);
    expect(jpegSize(file)).toEqual({ width: 600, height: 800 });
  });

  it("has a 1200×630 JPEG link preview image", () => {
    const file = dir + TEMPLATE_ASSET_FILES.ogDefault;
    expect(existsSync(file), file).toBe(true);
    expect(jpegSize(file)).toEqual({ width: 1200, height: 630 });
  });
});
