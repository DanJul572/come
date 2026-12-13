import {
  ORDER_CHECK_INTERVAL_MS,
  ORDER_NOT_FOUND_MESSAGE,
  ORDER_NOT_PENDING_MESSAGE,
  ORDER_ONLINE_DISABLED_MESSAGE,
  ORDER_PAYMENT_WINDOW_HOURS,
  ORDER_TEMPLATE_UNAVAILABLE_MESSAGE,
  getCategory,
  getTemplateAssetUrl,
  isTemplateSlug,
  toWibDate,
  type AdminOrderItem,
  type AdminOrderPage,
  type CreateOrderData,
  type ListOrdersQuery,
  type OrderCreated,
  type OrderStatus,
  type PublicOrder,
  type SimulateOrderInput,
} from "@come/shared";
import { randomBytes } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { decryptPin, generateToken } from "../../shared/lib/crypto";
import { prisma } from "../../shared/lib/database";
import { logger, serializeError } from "../../shared/lib/logger";
import { invitationService } from "../invitation";
import {
  GatewayError,
  MockGateway,
  getPaymentGateway,
  outcomeOf,
  type GatewayStatus,
  type PaymentGateway,
} from "./gateway";
import { isUniqueViolation, orderRepository, type AdminOrderRow, type PublicOrderRow } from "./order.repository";

/** Business rules of online orders: docs/features/16-pemesanan-online.md §5. */

const HOUR_MS = 60 * 60 * 1000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Order page tokens are 24 base64url characters (generateToken); anything else cannot exist. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,32}$/;

/** Rule 11: when each order last asked the gateway. In memory, like the rate limiters. */
const lastChecks = new Map<string, number>();

function notFound(): AppError {
  return AppError.notFound(ORDER_NOT_FOUND_MESSAGE);
}

function gatewayFailed(): AppError {
  return new AppError(502, "GATEWAY_ERROR", "Layanan pembayaran sedang bermasalah. Coba lagi sebentar lagi.");
}

function requireGateway(): PaymentGateway {
  const gateway = getPaymentGateway();
  if (!gateway) throw new AppError(503, "ONLINE_ORDER_DISABLED", ORDER_ONLINE_DISABLED_MESSAGE);
  return gateway;
}

/** Rule 4: DATENGIN-YYYYMMDD-XXXXXX, the day in WIB, 6 characters without look-alikes (0/O, 1/I). */
function newOrderCode(now: Date): string {
  const day = toWibDate(now).replaceAll("-", "");
  const suffix = Array.from(randomBytes(6), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
  return `DATENGIN-${day}-${suffix}`;
}

/** Rule 1: the same templates as the catalog (fitur 14 rule 1). */
function isOrderable(template: {
  slug: string;
  isActive: boolean;
  isAvailable: boolean;
  price: number;
  categoryCode: string;
}) {
  return (
    template.isActive &&
    template.isAvailable &&
    template.price > 0 &&
    isTemplateSlug(template.slug) &&
    getCategory(template.categoryCode) !== undefined
  );
}

function toPublic(row: PublicOrderRow, gateway: PaymentGateway | null): PublicOrder {
  const invitation = row.invitation;
  const snap =
    gateway?.name === "midtrans" && gateway.clientKey && row.status === "PENDING" && row.snapToken
      ? { token: row.snapToken, clientKey: gateway.clientKey, isProduction: gateway.isProduction }
      : null;
  const access =
    row.status === "PAID" && invitation?.portalToken && invitation.portalPinEncrypted
      ? {
          portalUrl: new URL(`/kelola/${invitation.portalToken}`, config.appOrigin).toString(),
          pin: decryptPin(invitation.portalPinEncrypted),
        }
      : null;
  return {
    code: row.code,
    status: row.status,
    templateName: row.template.name,
    templateSlug: row.templateSlug,
    thumbnailUrl: getTemplateAssetUrl(row.templateSlug, "thumbnail"),
    amount: row.amount,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    expiresAt: row.expiresAt.toISOString(),
    paidAt: row.paidAt?.toISOString() ?? null,
    paymentType: row.paymentType,
    gateway: gateway?.name ?? "midtrans",
    snap,
    access,
  };
}

function toAdminItem(row: AdminOrderRow): AdminOrderItem {
  return {
    id: row.id,
    code: row.code,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    templateName: row.template.name,
    amount: row.amount,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail,
    paymentType: row.paymentType,
    paidAt: row.paidAt?.toISOString() ?? null,
    expiresAt: row.expiresAt.toISOString(),
    invitation: row.invitation ? { id: row.invitation.id, title: row.invitation.title } : null,
  };
}

async function requireOrder(token: string): Promise<PublicOrderRow> {
  if (!TOKEN_PATTERN.test(token)) throw notFound();
  const row = await orderRepository.findByToken(token);
  if (!row) throw notFound();
  return row;
}

/** A calendar day for the date column payments.paid_at (stored as UTC midnight). */
function dayColumn(moment: Date): Date {
  return new Date(`${toWibDate(moment)}T00:00:00.000Z`);
}

const STATUS_OF_OUTCOME: Partial<Record<ReturnType<typeof outcomeOf>, OrderStatus>> = {
  failed: "FAILED",
  cancelled: "CANCELLED",
  expired: "EXPIRED",
};

/**
 * Rules 9–10, 13–14: applies what the gateway says to the order, in one transaction holding
 * the order's row lock. Idempotent: a second "paid" makes no second invitation or payment.
 * A late payment of an order already EXPIRED/FAILED here still counts: the money came in.
 */
async function applyStatus(status: GatewayStatus, now: Date): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await orderRepository.lockByCode(tx, status.orderCode);
    if (!order) {
      logger.warn("Status pembayaran untuk pesanan yang tidak dikenal", { orderCode: status.orderCode });
      return;
    }
    const data: Prisma.OrderUncheckedUpdateInput = {
      lastNotification: JSON.parse(JSON.stringify(status.raw ?? null)) as Prisma.InputJsonValue,
    };
    // Rule 8: the amount must be exactly the order's.
    if (status.grossAmount !== order.amount) {
      logger.warn("Nominal pembayaran tidak sama dengan pesanan", {
        orderCode: order.code,
        expected: order.amount,
        received: status.grossAmount,
      });
      await tx.order.update({ where: { id: order.id }, data });
      return;
    }

    const outcome = outcomeOf(status);
    const paymentType = (status.paymentType ?? order.paymentType)?.slice(0, 30) ?? null;
    data.paymentType = paymentType;
    data.gatewayTransactionId = (status.transactionId ?? order.gatewayTransactionId)?.slice(0, 64) ?? null;

    if (outcome === "paid" && order.status !== "PAID" && order.status !== "REFUNDED") {
      const paidAt = status.settledAt ?? now;
      const invitation = await invitationService.createFromOrder(tx, {
        categoryCode: order.template.categoryCode,
        templateSlug: order.templateSlug,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
      });
      await tx.payment.create({
        data: {
          invitationId: invitation.id,
          amount: order.amount,
          paidAt: dayColumn(paidAt),
          method: "ONLINE",
          note: `Midtrans · ${paymentType ?? "-"} · ${order.code}`,
          orderId: order.id,
        },
      });
      Object.assign(data, { status: "PAID", paidAt, invitationId: invitation.id });
      logger.info("Pesanan online lunas", { orderCode: order.code, invitationId: invitation.id });
    } else if (order.status === "PENDING" && STATUS_OF_OUTCOME[outcome]) {
      data.status = STATUS_OF_OUTCOME[outcome];
    } else if (outcome === "refunded" && order.status === "PAID") {
      // Rule 16: the invitation stays as it is; the admin sees a warning.
      data.status = "REFUNDED";
    }
    await tx.order.update({ where: { id: order.id }, data });
  });
}

/** Asks the gateway and applies the answer; a gateway that does not know the order yet changes nothing. */
async function syncWithGateway(gateway: PaymentGateway, code: string, now: Date): Promise<void> {
  try {
    const status = await gateway.getStatus(code);
    if (status) await applyStatus(status, now);
  } catch (error) {
    if (!(error instanceof GatewayError)) throw error;
    logger.warn("Cek status pembayaran gagal", { orderCode: code, ...serializeError(error) });
  }
}

/** Rule 5: past its time to pay → EXPIRED, after one last question to the gateway. */
async function expireIfDue(row: PublicOrderRow, gateway: PaymentGateway | null, now: Date): Promise<PublicOrderRow> {
  if (row.status !== "PENDING" || row.expiresAt.getTime() > now.getTime()) return row;
  if (gateway) await syncWithGateway(gateway, row.code, now);
  await orderRepository.expireIfPending(row.id, now);
  return (await orderRepository.findByToken(row.token))!;
}

export const orderService = {
  /** POST /api/public/orders (rules 1–5). */
  async checkout(input: CreateOrderData, now: Date = new Date()): Promise<OrderCreated> {
    const gateway = requireGateway();
    const template = await orderRepository.findTemplate(input.templateSlug);
    if (!template || !isOrderable(template)) throw AppError.notFound(ORDER_TEMPLATE_UNAVAILABLE_MESSAGE);

    let order: PublicOrderRow | undefined;
    for (let attempt = 0; !order; attempt++) {
      try {
        order = await orderRepository.create({
          code: newOrderCode(now),
          token: generateToken(),
          templateSlug: template.slug,
          amount: template.price,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail,
          expiresAt: new Date(now.getTime() + ORDER_PAYMENT_WINDOW_HOURS * HOUR_MS),
        });
      } catch (error) {
        if (!isUniqueViolation(error) || attempt >= 2) throw error; // the same random code twice
      }
    }

    try {
      const { snapToken } = await gateway.createTransaction({
        orderCode: order.code,
        amount: order.amount,
        itemName: `Undangan ${template.name}`,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        expiryHours: ORDER_PAYMENT_WINDOW_HOURS,
      });
      if (snapToken) await orderRepository.setSnapToken(order.id, snapToken);
    } catch (error) {
      // Nothing was paid: the order goes, so the customer simply tries again.
      await orderRepository.delete(order.id);
      logger.error("Transaksi gateway gagal dibuat", { orderCode: order.code, ...serializeError(error) });
      throw gatewayFailed();
    }
    return { token: order.token };
  },

  /** GET /api/public/orders/:token: the order page. */
  async get(token: string, now: Date = new Date()): Promise<PublicOrder> {
    const gateway = getPaymentGateway();
    const row = await expireIfDue(await requireOrder(token), gateway, now);
    return toPublic(row, gateway);
  },

  /** POST /api/public/orders/:token/check (rule 11): the backup for a missed notification. */
  async check(token: string, now: Date = new Date()): Promise<PublicOrder> {
    const gateway = getPaymentGateway();
    let row = await requireOrder(token);
    if (gateway && row.status === "PENDING") {
      const last = lastChecks.get(row.id);
      if (last === undefined || now.getTime() - last >= ORDER_CHECK_INTERVAL_MS) {
        if (lastChecks.size > 10_000) lastChecks.clear();
        lastChecks.set(row.id, now.getTime());
        await syncWithGateway(gateway, row.code, now);
        row = (await orderRepository.findByToken(token))!;
      }
    }
    return toPublic(await expireIfDue(row, gateway, now), gateway);
  },

  /** POST /api/public/orders/:token/simulate: the mock gateway only (rule 12). */
  async simulate(token: string, input: SimulateOrderInput, now: Date = new Date()): Promise<PublicOrder> {
    const gateway = getPaymentGateway();
    if (!(gateway instanceof MockGateway)) throw notFound();
    const row = await requireOrder(token);
    if (row.status !== "PENDING") throw AppError.conflict(ORDER_NOT_PENDING_MESSAGE);
    // The same processing as a notification, without the signature check.
    await applyStatus(gateway.simulate(row.code, input.result, row.amount, now), now);
    return toPublic((await orderRepository.findByToken(token))!, gateway);
  },

  /**
   * POST /api/public/payments/midtrans/notification (rule 8): signature, then the status is
   * asked again from the gateway and only that answer is applied. An order unknown to the
   * gateway (e.g. the dashboard's test notification) is acknowledged and ignored.
   */
  async notification(body: unknown, now: Date = new Date()): Promise<void> {
    const gateway = getPaymentGateway();
    if (!gateway || gateway.name !== "midtrans") throw AppError.notFound();
    const claimed = gateway.verifyNotification(body);
    if (!claimed) {
      logger.warn("Notifikasi pembayaran dengan tanda tangan tidak valid");
      throw AppError.forbidden("Tanda tangan notifikasi tidak valid");
    }
    let confirmed: GatewayStatus | null;
    try {
      confirmed = await gateway.getStatus(claimed.orderCode);
    } catch (error) {
      if (!(error instanceof GatewayError)) throw error;
      logger.warn("Konfirmasi status pembayaran gagal", { orderCode: claimed.orderCode, ...serializeError(error) });
      throw gatewayFailed(); // not 2xx: Midtrans sends the notification again later
    }
    if (confirmed) await applyStatus(confirmed, now);
  },

  /** GET /api/admin/orders (rule 21). */
  async list(query: ListOrdersQuery): Promise<AdminOrderPage> {
    const where: Prisma.OrderWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.q) {
      const contains = { contains: query.q, mode: "insensitive" } as const;
      where.OR = [{ code: contains }, { customerName: contains }, { customerPhone: contains }];
    }
    const { rows, total } = await orderRepository.findPage(where, (query.page - 1) * query.pageSize, query.pageSize);
    return { items: rows.map(toAdminItem), total, page: query.page, pageSize: query.pageSize };
  },
};

/** Tests only: forget the check times of rule 11. */
export function resetOrderChecksForTests(): void {
  lastChecks.clear();
}
