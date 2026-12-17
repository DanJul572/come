import { randomUUID } from "node:crypto";
import {
  DEMO_WISHES,
  PORTAL_PREPARING_MESSAGE,
  WISH_CLOSED_MESSAGE,
  WISH_NOT_FOUND_MESSAGE,
  WISH_PUBLIC_PAGE_SIZE,
  WISH_READ_ONLY_MESSAGE,
  createWishSchema,
  getEffectiveStatus,
  getPortalAccessLevel,
  getSlugFormatError,
  isGuestCodeFormat,
  type EffectiveStatus,
  type ListWishesQuery,
  type PublicWish,
  type PublicWishPage,
  type PublicWishes,
  type WishItem,
  type WishListPage,
  type WishSubmitResult,
  type WishSummary,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { guestService, type GuestActor } from "../guest";
import { decodeWishCursor, encodeWishCursor } from "./wish.cursor";
import { buildWishCsv, wishCsvFilename } from "./wish.export";
import {
  isForeignKeyViolation,
  isUniqueViolation,
  wishRepository,
  type WishInvitationRow,
  type WishItemRow,
  type WishSavedRow,
  type WishWrite,
} from "./wish.repository";
import { isWishOpen, isWishSectionEnabled } from "./wish.rules";

/**
 * Business rules of the wishes feature: docs/features/17-ucapan.md §5.
 * The admin and the portal share every function; the actor decides what is allowed
 * (rules 23–25), so the rules are checked here, not in the routes.
 */

/** Same actors as the guest list: the portal middleware of fitur 11 resolves the token. */
export type WishActor = GuestActor;

const INVITATION_NOT_FOUND_MESSAGE = "Undangan tidak ditemukan";
const MINUTE_MS = 60 * 1000;

function toPublic(row: { id: string; name: string; message: string; sentAt: Date }): PublicWish {
  return { id: row.id, name: row.name, message: row.message, sentAt: row.sentAt.toISOString() };
}

function toItem(row: WishItemRow): WishItem {
  return {
    id: row.id,
    name: row.name,
    registered: row.guestId !== null,
    message: row.message,
    isHidden: row.isHidden,
    sentAt: row.sentAt.toISOString(),
  };
}

/** Rule 16: one more row than the page tells whether there is a next page. */
async function visiblePage(invitationId: string, cursor: string | undefined): Promise<PublicWishPage> {
  const after = cursor ? decodeWishCursor(cursor) : null;
  const rows = await wishRepository.findVisiblePage(invitationId, after, WISH_PUBLIC_PAGE_SIZE + 1);
  const page = rows.slice(0, WISH_PUBLIC_PAGE_SIZE);
  const last = page.at(-1);
  return {
    items: page.map(toPublic),
    nextCursor: rows.length > WISH_PUBLIC_PAGE_SIZE && last ? encodeWishCursor(last) : null,
  };
}

const EMPTY_PAGE: PublicWishPage = { items: [], nextCursor: null };

/**
 * The invitation, if the actor may see its wishes (rules 23–25). The demo invitation has
 * none: 404, as if it did not exist. A customer sees them while AKTIF or BERAKHIR, and
 * changes them only while AKTIF (`write`).
 */
async function requireInvitation(invitationId: string, actor: WishActor, write = false): Promise<WishInvitationRow> {
  const invitation = await wishRepository.findInvitation(invitationId);
  if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
  if (actor.kind === "admin") return invitation;
  const access = getPortalAccessLevel(invitation);
  if (access === "write") return invitation;
  if (access === "read") {
    if (write) throw AppError.forbidden(WISH_READ_ONLY_MESSAGE);
    return invitation;
  }
  // A paid online order being prepared (fitur 16 rule 17): the Kehadiran tab does not exist yet.
  if (access === "prepare") throw AppError.forbidden(PORTAL_PREPARING_MESSAGE);
  throw AppError.portalClosed();
}

/**
 * Rule 5 for a registered guest: one row, upserted. A parallel first submission can still
 * lose the race on the unique index; trying once more then updates the row the other one
 * created. If the guest was deleted meanwhile, the wish is kept as an unregistered entry.
 */
async function saveForGuest(guestId: string, data: WishWrite): Promise<WishSavedRow> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await wishRepository.upsertForGuest(guestId, data);
    } catch (error) {
      if (isForeignKeyViolation(error)) return wishRepository.createUnregistered(data);
      if (isUniqueViolation(error) && attempt < 2) continue;
      throw error;
    }
  }
}

export const wishService = {
  /** POST /api/public/invitations/:slug/wishes (rules 4–10). `body` is the raw JSON body. */
  async submit(slug: string, body: unknown, now: Date = new Date()): Promise<WishSubmitResult> {
    if (getSlugFormatError(slug) !== null) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const invitation = await wishRepository.findInvitationBySlug(slug);
    if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const status = getEffectiveStatus(invitation, now);
    if (status === "DRAF") throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    if (!isWishOpen(invitation.content, "public", status)) throw AppError.forbidden(WISH_CLOSED_MESSAGE);

    const input = createWishSchema.parse(body);
    // Rule 10: a filled honeypot is a bot. It gets the same answer, so it cannot tell.
    if (input.website) {
      return { wish: { id: randomUUID(), name: input.name, message: input.message, sentAt: now.toISOString() }, listed: true };
    }

    const guest =
      input.guestCode && isGuestCodeFormat(input.guestCode)
        ? await guestService.findByCode(invitation.id, input.guestCode)
        : null;
    const data: WishWrite = {
      invitationId: invitation.id,
      // Rule 4: a registered guest's name comes from the guest list.
      name: guest?.name ?? input.name,
      message: input.message,
      sentAt: now,
    };
    const row = guest ? await saveForGuest(guest.id, data) : await wishRepository.createUnregistered(data);
    // Rule 7: a hidden wish (rule 5) is not added to the list on the page.
    return { wish: toPublic(row), listed: !row.isHidden };
  },

  /**
   * The first page for the invitation page itself (rule 16); null when the section is off.
   * `mode` decides `open` (rule 6).
   */
  async firstPage(
    invitation: { id: string; content: unknown },
    mode: "public" | "preview",
    status: EffectiveStatus,
  ): Promise<PublicWishes | null> {
    if (!isWishSectionEnabled(invitation.content)) return null;
    const [page, total] = await Promise.all([
      visiblePage(invitation.id, undefined),
      wishRepository.countVisible(invitation.id),
    ]);
    return { ...page, total, open: isWishOpen(invitation.content, mode, status) };
  },

  /** Rule 18: the fixed sample wishes of the demo pages, without infinite scroll. */
  demoWishes(content: unknown, now: Date = new Date()): PublicWishes | null {
    if (!isWishSectionEnabled(content)) return null;
    const items = DEMO_WISHES.map((wish, index) => ({
      id: `demo-${index + 1}`,
      name: wish.name,
      message: wish.message,
      sentAt: new Date(now.getTime() - wish.minutesAgo * MINUTE_MS).toISOString(),
    })).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    return { items, nextCursor: null, total: items.length, open: true };
  },

  /** Rule 5: the registered guest's own wish, to fill the form again. */
  wishOfGuest(guestId: string): Promise<{ message: string } | null> {
    return wishRepository.findByGuest(guestId);
  },

  /**
   * GET /api/public/invitations/:slug/wishes?cursor= (§7): 404 when the page itself is
   * (DRAF, demo, unknown), an empty page when the list is not shown.
   */
  async publicPage(slug: string, cursor: string | undefined, now: Date = new Date()): Promise<PublicWishPage> {
    if (getSlugFormatError(slug) !== null) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const invitation = await wishRepository.findInvitationBySlug(slug);
    if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const status = getEffectiveStatus(invitation, now);
    if (status === "DRAF") throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    if (status !== "AKTIF" || !isWishSectionEnabled(invitation.content)) return EMPTY_PAGE;
    return visiblePage(invitation.id, cursor);
  },

  /** GET /api/public/preview/:token/wishes?cursor= (rule 18): any status. */
  async previewPage(token: string, cursor: string | undefined): Promise<PublicWishPage> {
    const invitation = await wishRepository.findInvitationByPreviewToken(token);
    if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    if (!isWishSectionEnabled(invitation.content)) return EMPTY_PAGE;
    return visiblePage(invitation.id, cursor);
  },

  /** Rules 26–28. */
  async list(invitationId: string, query: ListWishesQuery, actor: WishActor): Promise<WishListPage> {
    await requireInvitation(invitationId, actor);
    const filter = {
      hidden: query.visibility === "all" ? undefined : query.visibility === "hidden",
      query: query.q,
    };
    const { rows, total } = await wishRepository.findPage(
      invitationId,
      filter,
      (query.page - 1) * query.pageSize,
      query.pageSize,
    );
    return { items: rows.map(toItem), total, page: query.page, pageSize: query.pageSize };
  },

  /** Rule 29: every wish of the invitation, never the filtered list. */
  async summary(invitationId: string, actor: WishActor): Promise<WishSummary> {
    await requireInvitation(invitationId, actor);
    const { total, hidden } = await wishRepository.summarize(invitationId);
    return { total, visible: total - hidden, hidden };
  },

  /** Rule 23: hide or show again; never the text. */
  async setHidden(invitationId: string, wishId: string, isHidden: boolean, actor: WishActor): Promise<WishItem> {
    await requireInvitation(invitationId, actor, true);
    const row = await wishRepository.setHidden(invitationId, wishId, isHidden);
    if (!row) throw AppError.notFound(WISH_NOT_FOUND_MESSAGE);
    return toItem(row);
  },

  /** Rule 23: deleted for good; the dialog of the web says so first. */
  async remove(invitationId: string, wishId: string, actor: WishActor): Promise<void> {
    await requireInvitation(invitationId, actor, true);
    if (!(await wishRepository.delete(invitationId, wishId))) throw AppError.notFound(WISH_NOT_FOUND_MESSAGE);
  },

  /** Rules 30–31: every wish, whatever the filter. */
  async exportCsv(invitationId: string, actor: WishActor, now: Date = new Date()) {
    const invitation = await requireInvitation(invitationId, actor);
    const rows = await wishRepository.findAll(invitationId);
    return {
      filename: wishCsvFilename(invitation.slug ?? "undangan", now),
      content: buildWishCsv(rows.map(toItem)),
    };
  },
};
