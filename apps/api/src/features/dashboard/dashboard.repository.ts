import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

const endingSoonSelect = {
  id: true,
  title: true,
  slug: true,
  customerName: true,
  customerPhone: true,
  endsAt: true,
} as const;

const recentDraftSelect = { id: true, title: true, customerName: true, updatedAt: true } as const;

const unpaidSelect = {
  id: true,
  title: true,
  customerName: true,
  status: true,
  endsAt: true,
  activatedAt: true,
} as const;

/** Database access for the dashboard: queries only, the filters come from the service. */
export const dashboardRepository = {
  /** One COUNT per where-clause, in one transaction so they all see the same data. */
  countEach(wheres: Prisma.InvitationWhereInput[]): Promise<number[]> {
    return prisma.$transaction(wheres.map((where) => prisma.invitation.count({ where })));
  },

  async findEndingSoon(where: Prisma.InvitationWhereInput, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.invitation.findMany({
        where,
        select: endingSoonSelect,
        orderBy: [{ endsAt: "asc" }, { title: "asc" }, { id: "asc" }],
        take,
      }),
      prisma.invitation.count({ where }),
    ]);
    return { rows, total };
  },

  findRecentDrafts(where: Prisma.InvitationWhereInput, take: number) {
    return prisma.invitation.findMany({
      where,
      select: recentDraftSelect,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take,
    });
  },

  /** Fitur 16 rule 23: oldest payment first, the ones waiting longest. */
  async findPaidNotPublished(where: Prisma.InvitationWhereInput, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.invitation.findMany({
        where,
        select: {
          id: true,
          title: true,
          customerName: true,
          customerPhone: true,
          order: { select: { paidAt: true } },
        },
        orderBy: [{ order: { paidAt: "asc" } }, { id: "asc" }],
        take,
      }),
      prisma.invitation.count({ where }),
    ]);
    return { rows, total };
  },

  async findUnpaidActivated(where: Prisma.InvitationWhereInput, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.invitation.findMany({
        where,
        select: unpaidSelect,
        orderBy: [{ activatedAt: "desc" }, { id: "desc" }],
        take,
      }),
      prisma.invitation.count({ where }),
    ]);
    return { rows, total };
  },
};
