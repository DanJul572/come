import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** Database access for the music feature: queries only, no business rules. */
export const musicRepository = {
  /** Sorted by title A–Z (§7); the list is small, so there is no paging. */
  findMany(filter: { isActive?: boolean | undefined }) {
    const where: Prisma.MusicWhereInput = {};
    if (filter.isActive !== undefined) where.isActive = filter.isActive;
    return prisma.music.findMany({ where, orderBy: [{ title: "asc" }, { createdAt: "asc" }] });
  },

  findById(id: string) {
    return prisma.music.findUnique({ where: { id } });
  },

  create(data: { title: string; url: string }) {
    return prisma.music.create({ data });
  },

  /** null when the music no longer exists (deleted by another admin meanwhile). */
  async update(id: string, data: { title: string; url: string; isActive: boolean }) {
    const { count } = await prisma.music.updateMany({ where: { id }, data });
    return count === 1 ? prisma.music.findUnique({ where: { id } }) : null;
  },

  /**
   * Throws a foreign key violation (isMusicInUse) when an invitation still points here:
   * the database refuses it even if an invitation picked the music after the count check.
   */
  async delete(id: string): Promise<void> {
    // deleteMany: a music deleted meanwhile by another admin is not an error.
    await prisma.music.deleteMany({ where: { id } });
  },
};

export type MusicRow = NonNullable<Awaited<ReturnType<typeof musicRepository.findById>>>;

/** The ON DELETE RESTRICT foreign key from invitations.music_id refused the delete (Prisma P2003). */
export function isMusicInUse(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}
