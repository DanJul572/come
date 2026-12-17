import { WISH_CURSOR_INVALID_MESSAGE } from "@come/shared";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";

/**
 * The cursor of the invitation's wish list (docs/features/17-ucapan.md rule 16): the
 * (sent_at, id) of the last wish already shown. The next page starts strictly after it,
 * so wishes sent meanwhile by other guests never cause a duplicate or a gap. Opaque to
 * the browser: base64url of "<ISO time>|<uuid>".
 */
export interface WishCursor {
  sentAt: Date;
  id: string;
}

const uuidSchema = z.uuid();

export function encodeWishCursor(cursor: WishCursor): string {
  return Buffer.from(`${cursor.sentAt.toISOString()}|${cursor.id}`, "utf8").toString("base64url");
}

/** A cursor that was not made by encodeWishCursor is a 422, never a database error. */
export function decodeWishCursor(value: string): WishCursor {
  const [time, id, ...rest] = Buffer.from(value, "base64url").toString("utf8").split("|");
  const sentAt = new Date(time ?? "");
  if (rest.length > 0 || Number.isNaN(sentAt.getTime()) || !uuidSchema.safeParse(id).success) {
    throw AppError.invalidField("cursor", WISH_CURSOR_INVALID_MESSAGE);
  }
  return { sentAt, id: id! };
}
