import { Prisma, type GuestSource } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** Database access for the guest feature: queries only, no business rules. */

type Tx = Prisma.TransactionClient;

export interface GuestListFilter {
  nameQuery?: string | undefined;
  phoneQuery?: string | null | undefined;
  sent?: boolean | undefined;
  /** true = has an RSVP, false = has none (docs/features/09-rsvp.md rule 18). */
  rsvp?: boolean | undefined;
}

/** The guest's RSVP, shown in the list (docs/features/09-rsvp.md rule 18). */
const withRsvp = {
  rsvp: { select: { attendance: true, pax: true, respondedAt: true } },
} as const satisfies Prisma.GuestInclude;

function listWhere(invitationId: string, filter: GuestListFilter): Prisma.GuestWhereInput {
  const where: Prisma.GuestWhereInput = { invitationId };
  if (filter.sent !== undefined) where.sentAt = filter.sent ? { not: null } : null;
  if (filter.rsvp !== undefined) where.rsvp = filter.rsvp ? { isNot: null } : { is: null };
  if (filter.nameQuery) {
    const or: Prisma.GuestWhereInput[] = [{ name: { contains: filter.nameQuery, mode: "insensitive" } }];
    if (filter.phoneQuery) or.push({ phone: { contains: filter.phoneQuery } });
    where.OR = or;
  }
  return where;
}

export const guestRepository = {
  /** What the rules need from the invitation (status for the customer, slug for links). */
  findInvitation(id: string) {
    return prisma.invitation.findUnique({
      where: { id },
      select: { id: true, isDemo: true, slug: true, status: true, endsAt: true, source: true },
    });
  },

  /**
   * Rule 6: run `work` in a transaction holding a lock on the invitation row, so guest
   * writes of one invitation happen one after another (limit and duplicate checks stay true).
   */
  withInvitationLock<T>(invitationId: string, work: (tx: Tx) => Promise<T>): Promise<T> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM invitations WHERE id = ${invitationId}::uuid FOR UPDATE`;
      return work(tx);
    });
  },

  /** Newest first (rule 20); id breaks ties of one import. */
  async findPage(invitationId: string, filter: GuestListFilter, skip: number, take: number) {
    const where = listWhere(invitationId, filter);
    const [rows, total, all, sent] = await prisma.$transaction([
      prisma.guest.findMany({ where, include: withRsvp, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take }),
      prisma.guest.count({ where }),
      prisma.guest.count({ where: { invitationId } }),
      prisma.guest.count({ where: { invitationId, sentAt: { not: null } } }),
    ]);
    return { rows, total, counts: { total: all, sent } };
  },

  findById(invitationId: string, id: string, tx: Tx = prisma) {
    return tx.guest.findFirst({ where: { id, invitationId }, include: withRsvp });
  },

  findByCode(invitationId: string, code: string) {
    return prisma.guest.findUnique({
      where: { invitationId_code: { invitationId, code } },
      select: { id: true, name: true, code: true },
    });
  },

  count(tx: Tx, invitationId: string) {
    return tx.guest.count({ where: { invitationId } });
  },

  /** Phones and codes already used in the invitation, read under the lock. */
  async findTaken(tx: Tx, invitationId: string) {
    const rows = await tx.guest.findMany({ where: { invitationId }, select: { phone: true, code: true } });
    return { phones: new Set(rows.map((row) => row.phone)), codes: new Set(rows.map((row) => row.code)) };
  },

  isPhoneTaken(tx: Tx, invitationId: string, phone: string, exceptId?: string) {
    return tx.guest
      .findFirst({ where: { invitationId, phone, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } })
      .then((row) => row !== null);
  },

  create(tx: Tx, data: { invitationId: string; name: string; phone: string; code: string; source: GuestSource }) {
    return tx.guest.create({ data, include: withRsvp });
  },

  createMany(tx: Tx, data: Prisma.GuestCreateManyInput[]) {
    return tx.guest.createMany({ data });
  },

  update(tx: Tx, id: string, data: Prisma.GuestUpdateInput) {
    return tx.guest.update({ where: { id }, data, include: withRsvp });
  },

  /** docs/features/10-whatsapp.md rules 13–15. null when the guest is not in this invitation. */
  async setSentAt(invitationId: string, id: string, sentAt: Date | null) {
    const { count } = await prisma.guest.updateMany({ where: { id, invitationId }, data: { sentAt } });
    return count === 1 ? this.findById(invitationId, id) : null;
  },

  /** docs/features/09-rsvp.md rule 10: the RSVP keeps the guest's current name. */
  renameRsvp(tx: Tx, guestId: string, name: string) {
    return tx.rsvp.updateMany({ where: { guestId }, data: { name } });
  },

  /** docs/features/17-ucapan.md rule 20: the wish keeps the guest's current name; its sent_at stays. */
  renameWish(tx: Tx, guestId: string, name: string) {
    return tx.wish.updateMany({ where: { guestId }, data: { name } });
  },

  async delete(invitationId: string, id: string): Promise<boolean> {
    const { count } = await prisma.guest.deleteMany({ where: { id, invitationId } });
    return count === 1;
  },

  /** Ids of another invitation are ignored (rule 27). */
  async deleteMany(invitationId: string, ids: string[]): Promise<number> {
    const { count } = await prisma.guest.deleteMany({ where: { invitationId, id: { in: ids } } });
    return count;
  },
};

export type GuestRow = NonNullable<Awaited<ReturnType<typeof guestRepository.findById>>>;
export type GuestInvitationRow = NonNullable<Awaited<ReturnType<typeof guestRepository.findInvitation>>>;

/** A unique index refused the write (Prisma P2002): a parallel write that skipped the lock. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
