import {
  MEDIA_NOT_FOUND_MESSAGE,
  ONLINE_PAYMENT_LOCKED_MESSAGE,
  PAYMENT_NOT_FOUND_MESSAGE,
  type MonthlyRevenue,
  type PaymentData,
  type PaymentItem,
  type PaymentList,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { mediaService } from "../media";
import { isForeignKeyViolation, paymentRepository, type PaymentRow, type PaymentWrite } from "./payment.repository";

/** Business rules of payment records: docs/features/12-pembayaran.md §5. */

const INVITATION_NOT_FOUND_MESSAGE = "Undangan tidak ditemukan";

/** A calendar day: stored as a date column, which Prisma reads and writes as UTC midnight. */
function fromIsoDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toItem(row: PaymentRow): PaymentItem {
  return {
    id: row.id,
    amount: row.amount,
    paidAt: toIsoDay(row.paidAt),
    method: row.method,
    note: row.note,
    locked: row.method === "ONLINE",
    orderCode: row.order?.code ?? null,
    proof: row.proofMedia ? { mediaId: row.proofMedia.id, url: mediaService.urlOf(row.proofMedia.path) } : null,
    createdByName: row.createdBy?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Fitur 16 rule 14: a payment recorded from an online order cannot be changed or deleted. */
async function assertAdminWritable(invitationId: string, paymentId: string): Promise<void> {
  const row = await paymentRepository.findOne(invitationId, paymentId);
  if (row?.method === "ONLINE") throw AppError.conflict(ONLINE_PAYMENT_LOCKED_MESSAGE);
}

/** Rule 8: any status; the demo invitation has no payments (404, as if it did not exist). */
async function requireInvitation(invitationId: string) {
  const invitation = await paymentRepository.findInvitation(invitationId);
  if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
  return invitation;
}

function proofNotFound(): AppError {
  return AppError.invalidField("proofMediaId", MEDIA_NOT_FOUND_MESSAGE);
}

/** Rule 6: the proof must be an image of this invitation. */
async function toWrite(invitationId: string, input: PaymentData, adminId: string): Promise<PaymentWrite> {
  if (input.proofMediaId !== null && !(await mediaService.findOwnImage(invitationId, input.proofMediaId))) {
    throw proofNotFound();
  }
  return {
    amount: input.amount,
    paidAt: fromIsoDay(input.paidAt),
    method: input.method,
    note: input.note,
    proofMediaId: input.proofMediaId,
    updatedById: adminId,
  };
}

/**
 * A foreign key refused the write: the invitation was deleted meanwhile (404), or the
 * orphan cleanup removed the proof between the check and the write (rule 7).
 */
async function explainForeignKeyViolation(invitationId: string): Promise<AppError> {
  await requireInvitation(invitationId);
  return proofNotFound();
}

export const paymentService = {
  async list(invitationId: string): Promise<PaymentList> {
    const invitation = await requireInvitation(invitationId);
    const items = (await paymentRepository.findByInvitation(invitationId)).map(toItem);
    return {
      items,
      total: items.reduce((sum, item) => sum + item.amount, 0),
      count: items.length,
      templatePrice: invitation.template?.price ?? 0,
    };
  },

  async create(invitationId: string, input: PaymentData, adminId: string): Promise<PaymentItem> {
    await requireInvitation(invitationId);
    const data = await toWrite(invitationId, input, adminId);
    try {
      return toItem(await paymentRepository.create(invitationId, data));
    } catch (error) {
      if (isForeignKeyViolation(error)) throw await explainForeignKeyViolation(invitationId);
      throw error;
    }
  },

  /** Rule 12: no locking, the last save wins. The old proof becomes an orphan (rule 7). */
  async update(invitationId: string, paymentId: string, input: PaymentData, adminId: string): Promise<PaymentItem> {
    await requireInvitation(invitationId);
    await assertAdminWritable(invitationId, paymentId);
    const data = await toWrite(invitationId, input, adminId);
    let row: PaymentRow | null;
    try {
      row = await paymentRepository.update(invitationId, paymentId, data);
    } catch (error) {
      if (isForeignKeyViolation(error)) throw await explainForeignKeyViolation(invitationId);
      throw error;
    }
    if (!row) throw AppError.notFound(PAYMENT_NOT_FOUND_MESSAGE);
    return toItem(row);
  },

  /** Rule 12. The proof file stays until the daily orphan cleanup (rule 7). */
  async remove(invitationId: string, paymentId: string): Promise<void> {
    await requireInvitation(invitationId);
    await assertAdminWritable(invitationId, paymentId);
    if (!(await paymentRepository.delete(invitationId, paymentId))) throw AppError.notFound(PAYMENT_NOT_FOUND_MESSAGE);
  },

  /**
   * Rule 14: revenue of one calendar month (month 1–12). paid_at is a WIB calendar day,
   * so the month is simply its first day up to the first day of the next month.
   */
  async revenueOfMonth(year: number, month: number): Promise<MonthlyRevenue> {
    const from = new Date(Date.UTC(year, month - 1, 1));
    const to = new Date(Date.UTC(year, month, 1));
    return paymentRepository.sumBetween(from, to);
  },
};
