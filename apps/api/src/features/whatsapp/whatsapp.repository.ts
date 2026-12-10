import { prisma } from "../../shared/lib/database";

/** Database access for the WhatsApp feature: queries only, no business rules. */
export const whatsappRepository = {
  /** What the message rules need: status for the customer, title and date for the variables. */
  findInvitation(id: string) {
    return prisma.invitation.findUnique({
      where: { id },
      select: {
        id: true,
        isDemo: true,
        status: true,
        endsAt: true,
        categoryCode: true,
        waMessage: true,
        title: true,
        eventDate: true,
      },
    });
  },

  /** null = follow the category default (docs/features/10-whatsapp.md rules 5–7). */
  saveMessage(id: string, waMessage: string | null) {
    return prisma.invitation.update({ where: { id }, data: { waMessage }, select: { waMessage: true } });
  },
};

export type WhatsappInvitationRow = NonNullable<Awaited<ReturnType<typeof whatsappRepository.findInvitation>>>;
