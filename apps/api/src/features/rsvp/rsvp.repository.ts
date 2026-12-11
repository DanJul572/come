import { Prisma, type RsvpAttendance } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** Database access for the RSVP feature: queries only, no business rules. */

export interface RsvpListFilter {
  attendance?: RsvpAttendance | undefined;
  /** true = registered guests only, false = unregistered only. */
  registered?: boolean | undefined;
  nameQuery?: string | undefined;
  phoneQuery?: string | null | undefined;
}

/** The phone of the registered guest, for the list and the CSV. */
const withGuestPhone = { guest: { select: { phone: true } } } as const satisfies Prisma.RsvpInclude;

/** Rule 16: newest answer first; id breaks ties. */
const listOrder: Prisma.RsvpOrderByWithRelationInput[] = [{ respondedAt: "desc" }, { id: "desc" }];

function listWhere(invitationId: string, filter: RsvpListFilter): Prisma.RsvpWhereInput {
  const where: Prisma.RsvpWhereInput = { invitationId };
  if (filter.attendance) where.attendance = filter.attendance;
  if (filter.registered !== undefined) where.guestId = filter.registered ? { not: null } : null;
  if (filter.nameQuery) {
    const or: Prisma.RsvpWhereInput[] = [{ name: { contains: filter.nameQuery, mode: "insensitive" } }];
    if (filter.phoneQuery) or.push({ guest: { phone: { contains: filter.phoneQuery } } });
    where.OR = or;
  }
  return where;
}

export interface RsvpWrite {
  invitationId: string;
  name: string;
  attendance: RsvpAttendance;
  pax: number;
  respondedAt: Date;
}

export const rsvpRepository = {
  /** What the submit rules need (rules 3–4). */
  findInvitationBySlug(slug: string) {
    return prisma.invitation.findUnique({
      where: { slug },
      select: {
        id: true,
        isDemo: true,
        status: true,
        endsAt: true,
        content: true,
        rsvpDeadline: true,
        rsvpMaxPax: true,
      },
    });
  },

  /** What the admin/portal rules need (rules 12–13). */
  findInvitation(id: string) {
    return prisma.invitation.findUnique({
      where: { id },
      select: { id: true, isDemo: true, slug: true, status: true, endsAt: true, source: true },
    });
  },

  /**
   * Rule 2: a registered guest has one RSVP. The upsert is a single
   * INSERT … ON CONFLICT (guest_id) DO UPDATE, so parallel submissions cannot both insert.
   */
  upsertForGuest(guestId: string, data: RsvpWrite) {
    return prisma.rsvp.upsert({
      where: { guestId },
      create: { ...data, guestId },
      update: { name: data.name, attendance: data.attendance, pax: data.pax, respondedAt: data.respondedAt },
    });
  },

  /** Rule 2: a free link always adds a row. */
  createUnregistered(data: RsvpWrite) {
    return prisma.rsvp.create({ data });
  },

  /** Rule 8: the previous answer of a registered guest. */
  findByGuest(guestId: string) {
    return prisma.rsvp.findUnique({ where: { guestId }, select: { attendance: true, pax: true } });
  },

  async findPage(invitationId: string, filter: RsvpListFilter, skip: number, take: number) {
    const where = listWhere(invitationId, filter);
    const [rows, total] = await prisma.$transaction([
      prisma.rsvp.findMany({ where, include: withGuestPhone, orderBy: listOrder, skip, take }),
      prisma.rsvp.count({ where }),
    ]);
    return { rows, total };
  },

  /** Rule 21: the export has every RSVP, in the list order. */
  findAll(invitationId: string) {
    return prisma.rsvp.findMany({ where: { invitationId }, include: withGuestPhone, orderBy: listOrder });
  },

  /** The recap (§5 Rekap), all in one snapshot. */
  async summarize(invitationId: string) {
    const [groups, guests, responded] = await prisma.$transaction([
      prisma.rsvp.groupBy({
        by: ["attendance"],
        where: { invitationId },
        orderBy: { attendance: "asc" },
        _count: { _all: true },
        _sum: { pax: true },
      }),
      prisma.guest.count({ where: { invitationId } }),
      prisma.rsvp.count({ where: { invitationId, guestId: { not: null } } }),
    ]);
    return { groups, guests, responded };
  },

  async delete(invitationId: string, id: string): Promise<boolean> {
    const { count } = await prisma.rsvp.deleteMany({ where: { id, invitationId } });
    return count === 1;
  },
};

export type RsvpListRow = Awaited<ReturnType<typeof rsvpRepository.findAll>>[number];
export type RsvpInvitationRow = NonNullable<Awaited<ReturnType<typeof rsvpRepository.findInvitation>>>;

/** A foreign key refused the write (Prisma P2003): the guest was deleted meanwhile. */
export function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

/** A unique index refused the write (Prisma P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
