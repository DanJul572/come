import {
  RSVP_CLOSED_MESSAGE,
  RSVP_DELETE_FORBIDDEN_MESSAGE,
  RSVP_NOT_FOUND_MESSAGE,
  createRsvpSchema,
  formatPhone,
  PORTAL_PREPARING_MESSAGE,
  getEffectiveStatus,
  getPortalAccessLevel,
  getSlugFormatError,
  isGuestCodeFormat,
  normalizePhoneQuery,
  type ListRsvpsQuery,
  type RsvpAttendance,
  type RsvpItem,
  type RsvpListPage,
  type RsvpSubmitResult,
  type RsvpSummary,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { guestService, type GuestActor } from "../guest";
import { buildRsvpCsv, rsvpCsvFilename } from "./rsvp.export";
import {
  isForeignKeyViolation,
  isUniqueViolation,
  rsvpRepository,
  type RsvpInvitationRow,
  type RsvpListRow,
  type RsvpWrite,
} from "./rsvp.repository";
import { isRsvpOpen } from "./rsvp.rules";

/**
 * Business rules of the RSVP feature: docs/features/09-rsvp.md §5.
 * The admin functions take the actor, so the customer portal (fitur 11) reuses the same
 * rules through its own routes: rules 12–13 are checked here, not in the routes.
 */

/** Same actors as the guest list: the portal middleware of fitur 11 resolves the token. */
export type RsvpActor = GuestActor;

const INVITATION_NOT_FOUND_MESSAGE = "Undangan tidak ditemukan";

function toItem(row: RsvpListRow): RsvpItem {
  const phone = row.guest?.phone ?? null;
  return {
    id: row.id,
    name: row.name,
    registered: row.guestId !== null,
    phone,
    phoneDisplay: phone ? formatPhone(phone) : null,
    attendance: row.attendance,
    pax: row.pax,
    respondedAt: row.respondedAt.toISOString(),
  };
}

/**
 * The invitation, if the actor may see its RSVPs (rules 12–13). The demo invitation has
 * none: 404, as if it did not exist. A customer sees them while AKTIF or BERAKHIR.
 */
async function requireInvitation(invitationId: string, actor: RsvpActor): Promise<RsvpInvitationRow> {
  const invitation = await rsvpRepository.findInvitation(invitationId);
  if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
  if (actor.kind === "admin") return invitation;
  const access = getPortalAccessLevel(invitation);
  if (access === "write" || access === "read") return invitation;
  // A paid online order being prepared (fitur 16 rule 17): no RSVPs before publishing.
  if (access === "prepare") throw AppError.forbidden(PORTAL_PREPARING_MESSAGE);
  throw AppError.portalClosed();
}

/**
 * Rule 2 for a registered guest: one row, upserted. A parallel first submission can still
 * lose the race on the unique index when Prisma cannot use ON CONFLICT; trying once more
 * then updates the row the other one created. If the guest was deleted meanwhile, the
 * answer is kept as an unregistered entry (rule 4).
 */
async function saveForGuest(guestId: string, data: RsvpWrite): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rsvpRepository.upsertForGuest(guestId, data);
      return;
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        await rsvpRepository.createUnregistered(data);
        return;
      }
      if (isUniqueViolation(error) && attempt < 2) continue;
      throw error;
    }
  }
}

function summaryOf(
  groups: { attendance: RsvpAttendance; _count: { _all: number }; _sum: { pax: number | null } }[],
  guests: number,
  responded: number,
): RsvpSummary {
  const of = (attendance: RsvpAttendance) => {
    const group = groups.find((item) => item.attendance === attendance);
    return { responses: group?._count._all ?? 0, pax: group?._sum.pax ?? 0 };
  };
  const hadir = of("HADIR");
  const ragu = of("RAGU");
  const tidakHadir = of("TIDAK_HADIR");
  return {
    total: hadir.responses + ragu.responses + tidakHadir.responses,
    hadir,
    ragu,
    tidakHadir: { responses: tidakHadir.responses },
    guests: { total: guests, notResponded: Math.max(0, guests - responded) },
  };
}

export const rsvpService = {
  /** POST /api/public/invitations/:slug/rsvp (rules 1–4, 7). `body` is the raw JSON body. */
  async submit(slug: string, body: unknown, now: Date = new Date()): Promise<RsvpSubmitResult> {
    if (getSlugFormatError(slug) !== null) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const invitation = await rsvpRepository.findInvitationBySlug(slug);
    if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    const status = getEffectiveStatus(invitation);
    if (status === "DRAF") throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
    if (!isRsvpOpen(invitation, "public", status, now)) throw AppError.forbidden(RSVP_CLOSED_MESSAGE);

    const input = createRsvpSchema(invitation.rsvpMaxPax).parse(body);
    const result: RsvpSubmitResult = { attendance: input.attendance, pax: input.pax };
    // Rule 7: a filled honeypot is a bot. It gets the same answer, so it cannot tell.
    if (input.website) return result;

    const guest =
      input.guestCode && isGuestCodeFormat(input.guestCode)
        ? await guestService.findByCode(invitation.id, input.guestCode)
        : null;
    const data: RsvpWrite = {
      invitationId: invitation.id,
      // Rule 1: a registered guest's name comes from the guest list.
      name: guest?.name ?? input.name,
      attendance: input.attendance,
      pax: input.pax,
      respondedAt: now,
    };
    if (guest) await saveForGuest(guest.id, data);
    else await rsvpRepository.createUnregistered(data);
    return result;
  },

  /** Rule 8: the previous answer of a registered guest, for the invitation page. */
  answerOfGuest(guestId: string): Promise<{ attendance: RsvpAttendance; pax: number } | null> {
    return rsvpRepository.findByGuest(guestId);
  },

  /** Rules 14–17. */
  async list(invitationId: string, query: ListRsvpsQuery, actor: RsvpActor): Promise<RsvpListPage> {
    await requireInvitation(invitationId, actor);
    const filter = {
      attendance: query.attendance === "all" ? undefined : query.attendance,
      registered: query.registered === "all" ? undefined : query.registered === "yes",
      nameQuery: query.q,
      phoneQuery: query.q ? normalizePhoneQuery(query.q) : null,
    };
    const { rows, total } = await rsvpRepository.findPage(
      invitationId,
      filter,
      (query.page - 1) * query.pageSize,
      query.pageSize,
    );
    return { items: rows.map(toItem), total, page: query.page, pageSize: query.pageSize };
  },

  /** §5 Rekap: every RSVP of the invitation, never the filtered list. */
  async summary(invitationId: string, actor: RsvpActor): Promise<RsvpSummary> {
    await requireInvitation(invitationId, actor);
    const { groups, guests, responded } = await rsvpRepository.summarize(invitationId);
    return summaryOf(groups, guests, responded);
  },

  /** Rules 20–22. */
  async exportCsv(invitationId: string, actor: RsvpActor, now: Date = new Date()) {
    const invitation = await requireInvitation(invitationId, actor);
    const rows = await rsvpRepository.findAll(invitationId);
    return {
      filename: rsvpCsvFilename(invitation.slug ?? "undangan", now),
      content: buildRsvpCsv(rows.map(toItem)),
    };
  },

  /** Rule 12: only the admin deletes (e.g. spam from a free link). */
  async remove(invitationId: string, rsvpId: string, actor: RsvpActor): Promise<void> {
    await requireInvitation(invitationId, actor);
    if (actor.kind !== "admin") throw AppError.forbidden(RSVP_DELETE_FORBIDDEN_MESSAGE);
    if (!(await rsvpRepository.delete(invitationId, rsvpId))) throw AppError.notFound(RSVP_NOT_FOUND_MESSAGE);
  },
};
