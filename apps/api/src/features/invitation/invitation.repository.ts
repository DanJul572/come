import { Prisma, type InvitationStatus } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/**
 * Every read returns the invitation with what the admin pages need from its template, and
 * how many payments it has (fitur 12 rule 10).
 */
const withTemplate = {
  template: { select: { name: true, isAvailable: true } },
  _count: { select: { payments: true } },
  order: { select: { code: true, status: true, paidAt: true } },
} as const;

export type InvitationRow = Prisma.InvitationGetPayload<{ include: typeof withTemplate }>;

/** Database access for the invitation feature: queries only, no business rules. */
export const invitationRepository = {
  findById(id: string) {
    return prisma.invitation.findUnique({ where: { id }, include: withTemplate });
  },

  findDemoByCategory(categoryCode: string) {
    return prisma.invitation.findFirst({ where: { isDemo: true, categoryCode }, include: withTemplate });
  },

  findDemoIds() {
    return prisma.invitation.findMany({ where: { isDemo: true }, select: { id: true, categoryCode: true } });
  },

  /** The invitation that uses this slug, if any. */
  findIdBySlug(slug: string) {
    return prisma.invitation.findUnique({ where: { slug }, select: { id: true } });
  },

  async findPage(where: Prisma.InvitationWhereInput, skip: number, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.invitation.findMany({
        where,
        include: withTemplate,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      prisma.invitation.count({ where }),
    ]);
    return { rows, total };
  },

  create(data: Prisma.InvitationUncheckedCreateInput) {
    return prisma.invitation.create({ data, include: withTemplate });
  },

  /**
   * Optimistic locking (rule 26): writes only if updated_at is still the value the form
   * loaded. Returns false when another save came first (nothing is written then).
   */
  async updateIfUnchanged(id: string, updatedAt: Date, data: Prisma.InvitationUncheckedUpdateManyInput) {
    const { count } = await prisma.invitation.updateMany({ where: { id, updatedAt }, data });
    return count === 1;
  },

  /** A write without optimistic locking (the demo's music, questionnaire 07 D2). */
  update(id: string, data: Prisma.InvitationUncheckedUpdateInput) {
    return prisma.invitation.update({ where: { id }, data, include: withTemplate });
  },

  /** Status change guarded by the current status, so two clicks cannot both succeed. */
  async updateIfStatus(id: string, from: InvitationStatus[], data: Prisma.InvitationUncheckedUpdateManyInput) {
    const { count } = await prisma.invitation.updateMany({ where: { id, status: { in: from } }, data });
    return count === 1;
  },

  async deleteIfStatus(id: string, from: InvitationStatus[]) {
    const { count } = await prisma.invitation.deleteMany({ where: { id, isDemo: false, status: { in: from } } });
    return count === 1;
  },

  /** Number of (non-demo) invitations per template slug, for the template list. */
  async countByTemplate(): Promise<Map<string, number>> {
    const groups = await prisma.invitation.groupBy({
      by: ["templateSlug"],
      where: { isDemo: false },
      _count: { _all: true },
    });
    return new Map(
      groups.flatMap((group) => (group.templateSlug ? [[group.templateSlug, group._count._all] as const] : [])),
    );
  },

  findTemplate(slug: string) {
    return prisma.template.findUnique({ where: { slug } });
  },

  /**
   * Number of invitations per music id, for the music list: any status, the demo and
   * invitations with the music switched off included (docs/features/06-musik.md rule 9).
   */
  async countByMusic(): Promise<Map<string, number>> {
    const groups = await prisma.invitation.groupBy({
      by: ["musicId"],
      where: { musicId: { not: null } },
      _count: { _all: true },
    });
    return new Map(groups.flatMap((group) => (group.musicId ? [[group.musicId, group._count._all] as const] : [])));
  },

  findMusic(id: string) {
    return prisma.music.findUnique({ where: { id } });
  },

  /**
   * Creates the demo invitations that do not exist yet. ON CONFLICT DO NOTHING (with the
   * one-demo-per-category index) keeps it safe when two API processes start together.
   */
  createMissingDemos(rows: Prisma.InvitationCreateManyInput[]) {
    return prisma.invitation.createMany({ data: rows, skipDuplicates: true });
  },
};

/**
 * true for a foreign key violation (Prisma P2003). On a settings save the only foreign key
 * that can fail is music_id: the music was deleted after the check.
 */
export function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

/** true for a unique constraint violation (Prisma P2002), e.g. a slug taken by a parallel request. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
