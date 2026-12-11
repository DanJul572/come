import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** What the order page needs: the template's name and the portal of the invitation. */
const withPublic = {
  template: { select: { name: true } },
  invitation: { select: { portalToken: true, portalPinEncrypted: true } },
} as const;

export type PublicOrderRow = Prisma.OrderGetPayload<{ include: typeof withPublic }>;

const withAdmin = {
  template: { select: { name: true } },
  invitation: { select: { id: true, title: true } },
} as const;

export type AdminOrderRow = Prisma.OrderGetPayload<{ include: typeof withAdmin }>;

/** The order row as locked inside the processing transaction, with its template's category. */
const withProcessing = { template: { select: { categoryCode: true } } } as const;
export type ProcessingOrderRow = Prisma.OrderGetPayload<{ include: typeof withProcessing }>;

/** Database access of online orders only. */
export const orderRepository = {
  findTemplate(slug: string) {
    return prisma.template.findUnique({ where: { slug } });
  },

  create(data: Prisma.OrderUncheckedCreateInput) {
    return prisma.order.create({ data, include: withPublic });
  },

  setSnapToken(id: string, snapToken: string | null) {
    return prisma.order.update({ where: { id }, data: { snapToken }, include: withPublic });
  },

  delete(id: string) {
    return prisma.order.delete({ where: { id } });
  },

  findByToken(token: string) {
    return prisma.order.findUnique({ where: { token }, include: withPublic });
  },

  /** Rule 5: PENDING past its time to pay → EXPIRED. false when it was no longer PENDING. */
  async expireIfPending(id: string, now: Date): Promise<boolean> {
    const { count } = await prisma.order.updateMany({
      where: { id, status: "PENDING", expiresAt: { lte: now } },
      data: { status: "EXPIRED" },
    });
    return count === 1;
  },

  /**
   * Rule 10: the order row locked FOR UPDATE until the transaction ends, so two
   * notifications of the same order are processed one after the other.
   */
  async lockByCode(tx: Prisma.TransactionClient, code: string): Promise<ProcessingOrderRow | null> {
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM orders WHERE code = ${code} FOR UPDATE`;
    const id = locked[0]?.id;
    return id ? tx.order.findUnique({ where: { id }, include: withProcessing }) : null;
  },

  async findPage(where: Prisma.OrderWhereInput, skip: number, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        include: withAdmin,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      prisma.order.count({ where }),
    ]);
    return { rows, total };
  },
};

/** A unique index refused the write (Prisma P2002): the same random code or token twice. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
