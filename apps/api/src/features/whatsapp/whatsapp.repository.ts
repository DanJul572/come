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
        source: true,
        categoryCode: true,
        waMessage: true,
        title: true,
        eventDate: true,
      },
    });
  },

  /** null = follow the category default (docs/features/10-whatsapp.md rules 5–7). */
  /**
   * Raw SQL so updated_at stays as it is: it is the version of the admin's content form,
   * and a WhatsApp message (often saved by the customer) must not make that form fail with
   * 409 EDIT_CONFLICT (docs/features/11-portal-customer.md rule 13).
   */
  async saveMessage(id: string, waMessage: string | null) {
    await prisma.$executeRaw`UPDATE invitations SET wa_message = ${waMessage} WHERE id = ${id}::uuid`;
    return { waMessage };
  },
};

export type WhatsappInvitationRow = NonNullable<Awaited<ReturnType<typeof whatsappRepository.findInvitation>>>;
