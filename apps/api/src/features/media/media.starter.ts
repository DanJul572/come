import { randomUUID } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AnyCategoryDefinition, Image } from "@come/shared";
import sharp from "sharp";
import type { Prisma } from "../../generated/prisma/client";
import { monthFolder, uploadUrl, writeUpload } from "./media.storage";

/**
 * Example images of a category's starter content (docs/features/16-pemesanan-online.md
 * rule 13a). The files live in apps/api/assets/starter-media/<category>/ (drawn by
 * src/scripts/starter-media-render.ts) and are COPIED per invitation as ordinary media rows,
 * so every media rule keeps working unchanged: rule 12 (only own media in content), the
 * orphan cleanup once the customer replaces them, and deletion with the invitation.
 */

export interface StarterAsset {
  key: string;
  webp: Buffer;
  /** Link-preview JPEG, for the keys in starter.ogImageKeys. */
  og: Buffer | null;
  width: number;
  height: number;
}

const ASSETS_FOLDER = path.join("assets", "starter-media");

/**
 * apps/api/assets/starter-media. Found by walking up from this module, because the module
 * sits at a different depth in development (src/features/media/) than in the bundle (dist/).
 */
async function findAssetsDir(): Promise<string> {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 5; i += 1) {
    const candidate = path.join(dir, ASSETS_FOLDER);
    try {
      await access(candidate);
      return candidate;
    } catch {
      dir = path.dirname(dir);
    }
  }
  throw new Error(`Folder ${ASSETS_FOLDER} tidak ditemukan`);
}

async function readAssets(category: AnyCategoryDefinition): Promise<StarterAsset[]> {
  const starter = category.starter!;
  const dir = path.join(await findAssetsDir(), category.code);
  return Promise.all(
    starter.imageKeys.map(async (key) => {
      const webp = await readFile(path.join(dir, `${key}.webp`));
      const og = starter.ogImageKeys.includes(key) ? await readFile(path.join(dir, `${key}-og.jpg`)) : null;
      const { width, height } = await sharp(webp).metadata();
      if (!width || !height) throw new Error(`Gambar contoh ${category.code}/${key}.webp tidak terbaca`);
      return { key, webp, og, width, height };
    }),
  );
}

/** Read once per category and kept in memory (about 200 KB); a failed read is tried again next time. */
const cache = new Map<string, Promise<StarterAsset[]>>();

/** The example images of a category, or null when it has no starter content. Throws when a file is missing. */
export function loadStarterAssets(category: AnyCategoryDefinition): Promise<StarterAsset[]> | null {
  if (!category.starter) return null;
  let assets = cache.get(category.code);
  if (!assets) {
    assets = readAssets(category);
    assets.catch(() => cache.delete(category.code));
    cache.set(category.code, assets);
  }
  return assets;
}

/** Tests only: forget the files read so far. */
export function resetStarterAssetsForTests(): void {
  cache.clear();
}

/**
 * Writes a copy of every asset under a new random id (like an upload, rule 11) and inserts
 * the media rows in the caller's transaction. Should that transaction roll back, the files
 * are left without a row and the daily cleanup removes them (rule 16).
 */
export async function copyStarterImages(
  tx: Prisma.TransactionClient,
  invitationId: string,
  assets: StarterAsset[],
  now: Date = new Date(),
): Promise<Record<string, Image>> {
  const folder = monthFolder(now);
  const images: Record<string, Image> = {};
  const rows: Prisma.MediaCreateManyInput[] = [];
  for (const asset of assets) {
    const id = randomUUID();
    const filePath = `${folder}/${id}.webp`;
    const ogPath = asset.og ? `${folder}/${id}-og.jpg` : null;
    await writeUpload(filePath, asset.webp);
    if (ogPath && asset.og) await writeUpload(ogPath, asset.og);
    rows.push({
      id,
      invitationId,
      path: filePath,
      ogPath,
      width: asset.width,
      height: asset.height,
      sizeBytes: asset.webp.length,
      // Put there by the system, not uploaded through the portal: like an admin upload whose
      // admin is unknown, so it is not marked PORTAL.
      uploadedById: null,
      uploadedVia: "ADMIN",
    });
    images[asset.key] = { mediaId: id, url: uploadUrl(filePath) };
  }
  await tx.media.createMany({ data: rows });
  return images;
}
