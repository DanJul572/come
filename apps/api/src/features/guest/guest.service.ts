import {
  GUEST_LIMIT_MESSAGE,
  GUEST_LIMIT_REACHED_MESSAGE,
  GUEST_MAX_PER_INVITATION,
  GUEST_NOT_FOUND_MESSAGE,
  GUEST_PHONE_TAKEN_MESSAGE,
  GUEST_READ_ONLY_MESSAGE,
  formatPhone,
  PORTAL_PREPARING_MESSAGE,
  getPortalAccessLevel,
  guestDuplicateInFileMessage,
  normalizePhoneQuery,
  type BulkDeleteGuestsInput,
  type GuestBulkDeleteResult,
  type GuestData,
  type GuestImportFailure,
  type GuestImportResult,
  type GuestItem,
  type GuestListPage,
  type ListGuestsQuery,
} from "@come/shared";
import type { GuestSource, Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { generateUniqueGuestCode } from "./guest.code";
import { parseGuestCsv } from "./guest.import";
import {
  guestRepository,
  isUniqueViolation,
  type GuestInvitationRow,
  type GuestRow,
} from "./guest.repository";

/**
 * Business rules of the guest list: docs/features/08-tamu.md §5.
 * Every function takes the actor, so the customer portal (fitur 11) reuses the same rules
 * through its own routes: the status rules (23–24) are checked here, not in the routes.
 */

/** Who is asking. The portal middleware of fitur 11 resolves the token to the invitation id. */
export type GuestActor = { kind: "admin" } | { kind: "customer" };

const INVITATION_NOT_FOUND_MESSAGE = "Undangan tidak ditemukan";

function personalLink(slug: string | null, code: string): string {
  const url = new URL(`/${slug ?? ""}`, config.appOrigin);
  url.searchParams.set("g", code);
  return url.toString();
}

function toItem(row: GuestRow, invitation: GuestInvitationRow): GuestItem {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    phoneDisplay: formatPhone(row.phone),
    code: row.code,
    link: personalLink(invitation.slug, row.code),
    sentAt: row.sentAt?.toISOString() ?? null,
    source: row.source,
    rsvp: row.rsvp
      ? { attendance: row.rsvp.attendance, pax: row.rsvp.pax, respondedAt: row.rsvp.respondedAt.toISOString() }
      : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function sourceOf(actor: GuestActor, viaCsv: boolean): GuestSource {
  if (actor.kind === "admin") return viaCsv ? "CSV_ADMIN" : "ADMIN";
  return viaCsv ? "CSV_CUSTOMER" : "CUSTOMER";
}

function phoneTaken(): AppError {
  return new AppError(409, "CONFLICT", GUEST_PHONE_TAKEN_MESSAGE, [{ path: "phone", message: GUEST_PHONE_TAKEN_MESSAGE }]);
}

/**
 * The invitation, if the actor may see its guests (rules 23–24). The demo invitation has
 * no guests: 404, as if it did not exist. `write` = the actor wants to change something.
 */
async function requireInvitation(invitationId: string, actor: GuestActor, write: boolean): Promise<GuestInvitationRow> {
  const invitation = await guestRepository.findInvitation(invitationId);
  if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
  if (actor.kind === "admin") return invitation;

  // Fitur 16 rule 17: guests can already be added while a paid online order is prepared.
  const access = getPortalAccessLevel(invitation);
  if (access === "write" || access === "prepare") return invitation;
  if (access === "read") {
    if (write) throw AppError.forbidden(GUEST_READ_ONLY_MESSAGE);
    return invitation;
  }
  throw AppError.portalClosed();
}

async function requireGuest(tx: Prisma.TransactionClient, invitationId: string, guestId: string): Promise<GuestRow> {
  const row = await guestRepository.findById(invitationId, guestId, tx);
  if (!row) throw AppError.notFound(GUEST_NOT_FOUND_MESSAGE);
  return row;
}

export const guestService = {
  async list(invitationId: string, query: ListGuestsQuery, actor: GuestActor): Promise<GuestListPage> {
    const invitation = await requireInvitation(invitationId, actor, false);
    const filter = {
      nameQuery: query.q,
      phoneQuery: query.q ? normalizePhoneQuery(query.q) : null,
      sent: query.sent === "all" ? undefined : query.sent === "yes",
      rsvp: query.rsvp === "all" ? undefined : query.rsvp === "responded",
    };
    const { rows, total, counts } = await guestRepository.findPage(
      invitationId,
      filter,
      (query.page - 1) * query.pageSize,
      query.pageSize,
    );
    return {
      items: rows.map((row) => toItem(row, invitation)),
      total,
      page: query.page,
      pageSize: query.pageSize,
      counts,
      limit: GUEST_MAX_PER_INVITATION,
    };
  },

  /** §4.1: lock, limit, duplicate, code. */
  async create(invitationId: string, input: GuestData, actor: GuestActor): Promise<GuestItem> {
    const invitation = await requireInvitation(invitationId, actor, true);
    try {
      const row = await guestRepository.withInvitationLock(invitationId, async (tx) => {
        const taken = await guestRepository.findTaken(tx, invitationId);
        if (taken.phones.size >= GUEST_MAX_PER_INVITATION) throw AppError.conflict(GUEST_LIMIT_REACHED_MESSAGE);
        if (taken.phones.has(input.phone)) throw phoneTaken();
        return guestRepository.create(tx, {
          invitationId,
          name: input.name,
          phone: input.phone,
          code: generateUniqueGuestCode(taken.codes),
          source: sourceOf(actor, false),
        });
      });
      return toItem(row, invitation);
    } catch (error) {
      if (isUniqueViolation(error)) throw phoneTaken();
      throw error;
    }
  },

  /**
   * Rule 4: the code never changes. Rule 7: a new phone number means "not sent yet".
   * docs/features/09-rsvp.md rule 10 and 17-ucapan.md rule 20: a new name is copied to the
   * guest's RSVP and wish.
   */
  async update(invitationId: string, guestId: string, input: GuestData, actor: GuestActor): Promise<GuestItem> {
    const invitation = await requireInvitation(invitationId, actor, true);
    try {
      const row = await guestRepository.withInvitationLock(invitationId, async (tx) => {
        const current = await requireGuest(tx, invitationId, guestId);
        const phoneChanged = current.phone !== input.phone;
        if (phoneChanged && (await guestRepository.isPhoneTaken(tx, invitationId, input.phone, guestId))) {
          throw phoneTaken();
        }
        if (current.name !== input.name) {
          await guestRepository.renameRsvp(tx, guestId, input.name);
          await guestRepository.renameWish(tx, guestId, input.name);
        }
        return guestRepository.update(tx, guestId, {
          name: input.name,
          phone: input.phone,
          ...(phoneChanged ? { sentAt: null } : {}),
        });
      });
      return toItem(row, invitation);
    } catch (error) {
      if (isUniqueViolation(error)) throw phoneTaken();
      throw error;
    }
  },

  /** Rule 26: the guest's RSVP stays (foreign key ON DELETE SET NULL, docs/features/09-rsvp.md rule 9). */
  async remove(invitationId: string, guestId: string, actor: GuestActor): Promise<void> {
    await requireInvitation(invitationId, actor, true);
    if (!(await guestRepository.delete(invitationId, guestId))) throw AppError.notFound(GUEST_NOT_FOUND_MESSAGE);
  },

  /** Rule 27. */
  async bulkDelete(invitationId: string, input: BulkDeleteGuestsInput, actor: GuestActor): Promise<GuestBulkDeleteResult> {
    await requireInvitation(invitationId, actor, true);
    return { deleted: await guestRepository.deleteMany(invitationId, [...new Set(input.ids)]) };
  },

  /**
   * §4.2: the file is read and checked row by row first; then, holding the lock, rows are
   * checked against the guests already there and saved up to the limit (rules 9–16).
   */
  async importCsv(invitationId: string, file: Uint8Array, actor: GuestActor): Promise<GuestImportResult> {
    await requireInvitation(invitationId, actor, true);
    const rows = parseGuestCsv(file);

    return guestRepository.withInvitationLock(invitationId, async (tx) => {
      const taken = await guestRepository.findTaken(tx, invitationId);
      let room = GUEST_MAX_PER_INVITATION - taken.phones.size;
      const firstRowOfPhone = new Map<string, number>();
      const failed: GuestImportFailure[] = [];
      const data: Prisma.GuestCreateManyInput[] = [];
      // Rule 16: rows of one import are listed in file order under "newest first", so the
      // first row gets the latest time and every next row a millisecond earlier.
      const now = Date.now();
      const source = sourceOf(actor, true);

      for (const row of rows) {
        const fail = (reason: string) => failed.push({ row: row.row, name: row.rawName, phone: row.rawPhone, reason });
        if (!row.valid) {
          fail(row.reason ?? "Data tidak valid");
          continue;
        }
        const firstRow = firstRowOfPhone.get(row.valid.phone);
        if (firstRow !== undefined) {
          fail(guestDuplicateInFileMessage(firstRow));
          continue;
        }
        firstRowOfPhone.set(row.valid.phone, row.row);
        if (taken.phones.has(row.valid.phone)) {
          fail(GUEST_PHONE_TAKEN_MESSAGE);
          continue;
        }
        if (room <= 0) {
          fail(GUEST_LIMIT_MESSAGE);
          continue;
        }
        room -= 1;
        data.push({
          invitationId,
          name: row.valid.name,
          phone: row.valid.phone,
          code: generateUniqueGuestCode(taken.codes),
          source,
          createdAt: new Date(now - data.length),
        });
      }

      if (data.length > 0) await guestRepository.createMany(tx, data);
      return { imported: data.length, failed };
    });
  },

  /**
   * "Sudah dikirim" on (now, also when sending again) or off: docs/features/10-whatsapp.md
   * rules 13–17. Any status for the admin (manual marking); AKTIF only for the customer.
   */
  async setSent(invitationId: string, guestId: string, sent: boolean, actor: GuestActor): Promise<GuestItem> {
    const invitation = await requireInvitation(invitationId, actor, true);
    // Nothing can be sent before the invitation is published (fitur 16 rule 17).
    if (actor.kind === "customer" && getPortalAccessLevel(invitation) === "prepare") {
      throw AppError.forbidden(PORTAL_PREPARING_MESSAGE);
    }
    const row = await guestRepository.setSentAt(invitationId, guestId, sent ? new Date() : null);
    if (!row) throw AppError.notFound(GUEST_NOT_FOUND_MESSAGE);
    return toItem(row, invitation);
  },

  /** For the import template endpoint: only checks that the invitation may be changed. */
  async assertCanImport(invitationId: string, actor: GuestActor): Promise<void> {
    await requireInvitation(invitationId, actor, true);
  },

  /**
   * The registered guest of ?g= on the invitation page (docs/features/07-tampilan-undangan.md).
   * A code of another invitation does not match (rule 5). The id is for the RSVP (fitur 09).
   */
  findByCode(invitationId: string, code: string): Promise<{ id: string; name: string; code: string } | null> {
    return guestRepository.findByCode(invitationId, code);
  },
};
