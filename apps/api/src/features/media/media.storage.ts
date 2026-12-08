import { randomBytes } from "node:crypto";
import { constants } from "node:fs";
import { access, mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../../shared/lib/config";

/**
 * Files of uploaded images in UPLOAD_DIR (docs/features/05-media.md). The database stores
 * paths RELATIVE to UPLOAD_DIR with forward slashes, e.g. "2026/12/<id>.webp", so the
 * folder can move (or be mounted elsewhere by Nginx) without touching the data.
 */

const PUBLIC_PREFIX = "/uploads/";

/** Public URL of a stored path: what the browser loads and what the content stores. */
export function uploadUrl(relativePath: string): string {
  return PUBLIC_PREFIX + relativePath;
}

/** "YYYY/MM" of the upload time (UTC), the folder a new file goes to. */
export function monthFolder(date: Date): string {
  return `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Absolute path inside UPLOAD_DIR. Refuses anything that would escape the folder (a bug). */
function absolutePath(relativePath: string): string {
  const absolute = path.resolve(config.uploadDir, relativePath);
  if (!absolute.startsWith(config.uploadDir + path.sep)) {
    throw new Error(`Path outside UPLOAD_DIR: ${relativePath}`);
  }
  return absolute;
}

/** Startup check (docs/01-arsitektur.md §7): the folder exists and the API may write to it. */
export async function ensureUploadDir(): Promise<void> {
  try {
    await mkdir(config.uploadDir, { recursive: true });
    await access(config.uploadDir, constants.W_OK);
  } catch (error) {
    throw new Error(`UPLOAD_DIR (${config.uploadDir}) tidak bisa dibuat atau ditulis: ${(error as Error).message}`);
  }
}

/**
 * Rule 8: written under a hidden temporary name first, then renamed. A crash halfway
 * leaves only a dot-file, which is never served (express.static ignores dot-files)
 * and is removed by the cleanup after 24 hours.
 */
export async function writeUpload(relativePath: string, data: Buffer): Promise<void> {
  const target = absolutePath(relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  const temporary = path.join(path.dirname(target), `.${path.basename(target)}.${randomBytes(4).toString("hex")}.tmp`);
  try {
    await writeFile(temporary, data);
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

/**
 * Deletes files; a file that is already gone counts as deleted. Never throws: returns the
 * paths that could not be deleted so the caller can log them (rule 17).
 */
export async function deleteUploads(relativePaths: string[]): Promise<{ failed: string[] }> {
  const failed: string[] = [];
  for (const relativePath of relativePaths) {
    try {
      await rm(absolutePath(relativePath), { force: true });
    } catch {
      failed.push(relativePath);
    }
  }
  return { failed };
}

export interface StoredFile {
  relativePath: string;
  modifiedAt: Date;
}

/** Every file in UPLOAD_DIR (also hidden temporary files), for the orphan cleanup. */
export async function listUploads(): Promise<StoredFile[]> {
  const files: StoredFile[] = [];
  const walk = async (relativeDir: string): Promise<void> => {
    const entries = await readdir(path.join(config.uploadDir, relativeDir), { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(relativePath);
      else if (entry.isFile()) files.push({ relativePath, modifiedAt: (await stat(absolutePath(relativePath))).mtime });
    }
  };
  await walk("");
  return files;
}
