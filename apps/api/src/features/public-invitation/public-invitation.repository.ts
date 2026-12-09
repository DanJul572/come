import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/**
 * Only the columns an invitation page may use. Internal columns (customer, tokens, PIN,
 * WhatsApp message) are never even read, so they cannot leak into a response.
 */
const viewColumns = {
  id: true,
  isDemo: true,
  categoryCode: true,
  templateSlug: true,
  slug: true,
  title: true,
  content: true,
  status: true,
  endsAt: true,
  rsvpDeadline: true,
  rsvpMaxPax: true,
  musicEnabled: true,
  music: { select: { url: true } },
  template: { select: { isAvailable: true } },
} as const satisfies Prisma.InvitationSelect;

export type ViewRow = Prisma.InvitationGetPayload<{ select: typeof viewColumns }>;

/** Read-only access to invitations for the public pages (docs/features/07-tampilan-undangan.md). */
export const publicInvitationRepository = {
  findBySlug(slug: string) {
    return prisma.invitation.findUnique({ where: { slug }, select: viewColumns });
  },

  findByPreviewToken(previewToken: string) {
    return prisma.invitation.findUnique({ where: { previewToken }, select: viewColumns });
  },

  findDemo(categoryCode: string) {
    return prisma.invitation.findFirst({ where: { isDemo: true, categoryCode }, select: viewColumns });
  },
};
