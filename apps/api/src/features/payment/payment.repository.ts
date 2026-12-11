import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** What the payment list shows besides the row itself. */
const withRelations = {
  proofMedia: { select: { id: true, path: true } },
  createdBy: { select: { name: true } },
  order: { select: { code: true } },
} as const;

/** ONLINE rows are recorded by the system and never written by the admin (fitur 16 rule 14). */
const adminWritable = { method: { not: "ONLINE" } } as const;

export type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof withRelations }>;

export interface PaymentWrite {
  amount: number;
  paidAt: Date;
  method: Prisma.PaymentUncheckedCreateInput["method"];
  note: string | null;
  proofMediaId: string | null;
  updatedById: string;
}

/** Database access for the payment feature: queries only, no business rules. */
export const paymentRepository = {
  /** Read-only use of invitations: whether it is a demo, and its template's current price. */
  findInvitation(id: string) {
    return prisma.invitation.findUnique({
      where: { id },
      select: { id: true, isDemo: true, template: { select: { price: true } } },
    });
  },

  /** §7: newest paid_at first, then newest recorded first. No paging: a handful per invitation. */
  findByInvitation(invitationId: string) {
    return prisma.payment.findMany({
      where: { invitationId },
      include: withRelations,
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    });
  },

  findOne(invitationId: string, id: string) {
    return prisma.payment.findFirst({ where: { id, invitationId }, include: withRelations });
  },

  create(invitationId: string, data: PaymentWrite) {
    return prisma.payment.create({
      data: { ...data, invitationId, createdById: data.updatedById },
      include: withRelations,
    });
  },

  /** null when the payment no longer exists (deleted by another admin meanwhile). */
  async update(invitationId: string, id: string, data: PaymentWrite) {
    const { count } = await prisma.payment.updateMany({ where: { id, invitationId, ...adminWritable }, data });
    return count === 1 ? this.findOne(invitationId, id) : null;
  },

  /** false when there was nothing to delete. */
  async delete(invitationId: string, id: string): Promise<boolean> {
    const { count } = await prisma.payment.deleteMany({ where: { id, invitationId, ...adminWritable } });
    return count === 1;
  },

  /** Rule 14: payments with paid_at in [from, to), demo invitations excluded. */
  async sumBetween(from: Date, to: Date) {
    const result = await prisma.payment.aggregate({
      where: { paidAt: { gte: from, lt: to }, invitation: { isDemo: false } },
      _sum: { amount: true },
      _count: { _all: true },
    });
    return { amount: result._sum.amount ?? 0, count: result._count._all };
  },
};

/** A foreign key refused the write (Prisma P2003): the invitation or the proof image is gone. */
export function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}
