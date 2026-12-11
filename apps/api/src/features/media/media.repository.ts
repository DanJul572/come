import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

const fileColumns = { id: true, invitationId: true, path: true, ogPath: true } as const;

export type MediaFiles = Prisma.MediaGetPayload<{ select: typeof fileColumns }>;

/** Every file of these media rows: the WebP and, if any, the link-preview JPEG. */
export function filePathsOf(rows: Pick<MediaFiles, "path" | "ogPath">[]): string[] {
  return rows.flatMap((row) => (row.ogPath ? [row.path, row.ogPath] : [row.path]));
}

/** Database access for the media feature: queries only, no business rules. */
export const mediaRepository = {
  create(data: Prisma.MediaUncheckedCreateInput) {
    return prisma.media.create({ data });
  },

  async invitationExists(id: string): Promise<boolean> {
    return (await prisma.invitation.count({ where: { id } })) === 1;
  },

  /** Read-only use of the invitations table: may the customer upload (fitur 15 rule 2)? */
  findInvitationStatus(id: string) {
    return prisma.invitation.findUnique({ where: { id }, select: { isDemo: true, status: true, endsAt: true, source: true } });
  },

  countOfInvitation(invitationId: string) {
    return prisma.media.count({ where: { invitationId } });
  },

  findByIds(ids: string[]) {
    return prisma.media.findMany({ where: { id: { in: ids } }, select: fileColumns });
  },

  /** The link preview version of one image of one invitation (fitur 07 rule 4). */
  findOgPath(invitationId: string, mediaId: string) {
    return prisma.media.findFirst({ where: { id: mediaId, invitationId }, select: { ogPath: true } });
  },

  findByInvitation(invitationId: string) {
    return prisma.media.findMany({ where: { invitationId }, select: fileColumns });
  },

  /** Candidates of the orphan cleanup: every media uploaded before `cutoff`. */
  findCreatedBefore(cutoff: Date) {
    return prisma.media.findMany({ where: { createdAt: { lt: cutoff } }, select: fileColumns });
  },

  /** Read-only use of the invitations table: content is where images are referenced. */
  findInvitationContents(ids: string[]) {
    return prisma.invitation.findMany({ where: { id: { in: ids } }, select: { id: true, content: true } });
  },

  /** Read-only use of the payments table: the proof images of these invitations (fitur 12 rule 7). */
  async findProofIds(invitationIds: string[]): Promise<string[]> {
    const rows = await prisma.payment.findMany({
      where: { invitationId: { in: invitationIds }, proofMediaId: { not: null } },
      select: { proofMediaId: true },
    });
    return rows.map((row) => row.proofMediaId!);
  },

  /** Every file path the database knows, to find files on disk that have no row. */
  async findAllPaths(): Promise<Set<string>> {
    return new Set(filePathsOf(await prisma.media.findMany({ select: { path: true, ogPath: true } })));
  },

  async deleteMany(ids: string[]): Promise<number> {
    const { count } = await prisma.media.deleteMany({ where: { id: { in: ids } } });
    return count;
  },
};

/** The invitation was deleted while the upload was processed (foreign key violation). */
export function isMissingInvitation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}
