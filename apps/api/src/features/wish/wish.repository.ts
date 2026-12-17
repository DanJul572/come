import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";
import type { WishCursor } from "./wish.cursor";

/** Database access for the wishes feature: queries only, no business rules. */

export interface WishListFilter {
  /** true = hidden only, false = visible only. */
  hidden?: boolean | undefined;
  /** Rule 26: in the name and in the text. */
  query?: string | undefined;
}

/** Rules 11 and 27: newest first; id breaks ties (and makes the cursor exact). */
const listOrder: Prisma.WishOrderByWithRelationInput[] = [{ sentAt: "desc" }, { id: "desc" }];

/** Rule 22: what the invitation page may see of a wish. */
const publicColumns = { id: true, name: true, message: true, sentAt: true } as const satisfies Prisma.WishSelect;

/** What the portal and the admin see (rule 28). */
const itemColumns = {
  id: true,
  name: true,
  guestId: true,
  message: true,
  isHidden: true,
  sentAt: true,
} as const satisfies Prisma.WishSelect;

function listWhere(invitationId: string, filter: WishListFilter): Prisma.WishWhereInput {
  const where: Prisma.WishWhereInput = { invitationId };
  if (filter.hidden !== undefined) where.isHidden = filter.hidden;
  if (filter.query) {
    where.OR = [
      { name: { contains: filter.query, mode: "insensitive" } },
      { message: { contains: filter.query, mode: "insensitive" } },
    ];
  }
  return where;
}

export interface WishWrite {
  invitationId: string;
  name: string;
  message: string;
  sentAt: Date;
}

const invitationRuleColumns = {
  id: true,
  isDemo: true,
  status: true,
  endsAt: true,
  content: true,
} as const satisfies Prisma.InvitationSelect;

export const wishRepository = {
  /** What the submit and list rules need (rules 6–7). */
  findInvitationBySlug(slug: string) {
    return prisma.invitation.findUnique({ where: { slug }, select: invitationRuleColumns });
  },

  findInvitationByPreviewToken(previewToken: string) {
    return prisma.invitation.findUnique({ where: { previewToken }, select: invitationRuleColumns });
  },

  /** What the admin/portal rules need (rules 23–25). */
  findInvitation(id: string) {
    return prisma.invitation.findUnique({
      where: { id },
      select: { id: true, isDemo: true, slug: true, status: true, endsAt: true, source: true },
    });
  },

  /**
   * Rule 5: a registered guest has one wish, upserted (INSERT … ON CONFLICT (guest_id) DO
   * UPDATE). The update leaves is_hidden alone, so a hidden wish stays hidden.
   */
  upsertForGuest(guestId: string, data: WishWrite) {
    return prisma.wish.upsert({
      where: { guestId },
      create: { ...data, guestId },
      update: { name: data.name, message: data.message, sentAt: data.sentAt },
      select: { ...publicColumns, isHidden: true },
    });
  },

  /** Rule 5: a free link always adds a row. */
  createUnregistered(data: WishWrite) {
    return prisma.wish.create({ data, select: { ...publicColumns, isHidden: true } });
  },

  /** Rule 5: the registered guest's own wish, hidden or not, to fill the form again. */
  findByGuest(guestId: string) {
    return prisma.wish.findUnique({ where: { guestId }, select: { message: true } });
  },

  /**
   * Rule 16: `take` visible wishes strictly older than the cursor, in the list order.
   * Served by the index (invitation_id, is_hidden, sent_at DESC, id DESC).
   */
  findVisiblePage(invitationId: string, cursor: WishCursor | null, take: number) {
    const where: Prisma.WishWhereInput = { invitationId, isHidden: false };
    if (cursor) {
      where.OR = [{ sentAt: { lt: cursor.sentAt } }, { sentAt: cursor.sentAt, id: { lt: cursor.id } }];
    }
    return prisma.wish.findMany({ where, select: publicColumns, orderBy: listOrder, take });
  },

  /** Rule 15: the count above the list (visible wishes only). */
  countVisible(invitationId: string) {
    return prisma.wish.count({ where: { invitationId, isHidden: false } });
  },

  async findPage(invitationId: string, filter: WishListFilter, skip: number, take: number) {
    const where = listWhere(invitationId, filter);
    const [rows, total] = await prisma.$transaction([
      prisma.wish.findMany({ where, select: itemColumns, orderBy: listOrder, skip, take }),
      prisma.wish.count({ where }),
    ]);
    return { rows, total };
  },

  /** Rule 31: the export has every wish, in the list order. */
  findAll(invitationId: string) {
    return prisma.wish.findMany({ where: { invitationId }, select: itemColumns, orderBy: listOrder });
  },

  /** Rule 29, in one snapshot. */
  async summarize(invitationId: string) {
    const [total, hidden] = await prisma.$transaction([
      prisma.wish.count({ where: { invitationId } }),
      prisma.wish.count({ where: { invitationId, isHidden: true } }),
    ]);
    return { total, hidden };
  },

  /** Rule 23: hide or show again. Leaves sent_at alone, so the order stays (rule 21). */
  async setHidden(invitationId: string, id: string, isHidden: boolean) {
    const { count } = await prisma.wish.updateMany({ where: { id, invitationId }, data: { isHidden } });
    if (count !== 1) return null;
    return prisma.wish.findUnique({ where: { id }, select: itemColumns });
  },

  async delete(invitationId: string, id: string): Promise<boolean> {
    const { count } = await prisma.wish.deleteMany({ where: { id, invitationId } });
    return count === 1;
  },
};

export type WishItemRow = Awaited<ReturnType<typeof wishRepository.findAll>>[number];
export type WishSavedRow = Awaited<ReturnType<typeof wishRepository.createUnregistered>>;
export type WishInvitationRow = NonNullable<Awaited<ReturnType<typeof wishRepository.findInvitation>>>;

/** A foreign key refused the write (Prisma P2003): the guest was deleted meanwhile. */
export function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

/** A unique index refused the write (Prisma P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
