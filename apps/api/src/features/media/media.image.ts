import {
  MEDIA_MAX_DIMENSION,
  MEDIA_MAX_PIXELS,
  MEDIA_OG_HEIGHT,
  MEDIA_OG_WIDTH,
  MEDIA_RESOLUTION_TOO_LARGE_MESSAGE,
  MEDIA_UNSUPPORTED_TYPE_MESSAGE,
} from "@come/shared";
import sharp, { type Metadata } from "sharp";
import { AppError } from "../../shared/errors/AppError";

/** Rule 1: decided by sharp from the file's bytes, never from its name or Content-Type. */
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);

const QUALITY = 80;

export interface ProcessedImage {
  webp: Buffer;
  width: number;
  height: number;
  /** JPEG 1200×630 for link previews, only when asked for (rule 6). */
  og: Buffer | null;
}

function unsupportedType(): AppError {
  return new AppError(415, "UNSUPPORTED_MEDIA_TYPE", MEDIA_UNSUPPORTED_TYPE_MESSAGE);
}

/**
 * Same input options for every pipeline:
 * - limitInputPixels: the decoder itself refuses images above 50 MP (rule 3);
 * - pages 1: an animated image keeps only its first frame (rule 4);
 * - autoOrient: rotate as the camera's EXIF orientation says, before EXIF is dropped.
 */
function open(input: Buffer) {
  return sharp(input, { limitInputPixels: MEDIA_MAX_PIXELS, pages: 1, autoOrient: true });
}

/**
 * Steps of docs/features/05-media.md §4. sharp writes NO metadata unless asked to, so
 * EXIF (camera, GPS location) is gone from every output, and colours are converted to
 * sRGB (e.g. CMYK JPEGs from design apps), which is sharp's default output.
 */
export async function processImage(input: Buffer, options: { og: boolean }): Promise<ProcessedImage> {
  let metadata: Metadata;
  try {
    metadata = await sharp(input).metadata();
  } catch {
    throw unsupportedType(); // not an image sharp can read at all
  }
  if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) throw unsupportedType();
  // Checked from the header before decoding, so a huge image costs no memory.
  if ((metadata.width ?? 0) * (metadata.height ?? 0) > MEDIA_MAX_PIXELS) {
    throw AppError.invalidField("file", MEDIA_RESOLUTION_TOO_LARGE_MESSAGE);
  }

  try {
    const { data: webp, info } = await open(input)
      .resize({ width: MEDIA_MAX_DIMENSION, height: MEDIA_MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer({ resolveWithObject: true });

    const og = options.og
      ? await open(input)
          .resize({ width: MEDIA_OG_WIDTH, height: MEDIA_OG_HEIGHT, fit: "cover", position: sharp.strategy.attention })
          .flatten({ background: "#ffffff" }) // JPEG has no transparency
          .jpeg({ quality: QUALITY, mozjpeg: true })
          .toBuffer()
      : null;

    return { webp, width: info.width, height: info.height, og };
  } catch {
    // The header was fine but the image data is broken (e.g. a truncated download).
    throw unsupportedType();
  }
}
