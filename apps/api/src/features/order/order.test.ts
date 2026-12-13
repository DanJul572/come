import {
  ONLINE_PAYMENT_LOCKED_MESSAGE,
  ORDER_AGREE_REQUIRED_MESSAGE,
  ORDER_NOT_PENDING_MESSAGE,
  PORTAL_PREPARING_MESSAGE,
  PUBLISH_EVENT_PASSED_MESSAGE,
  addDays,
  collectMediaIds,
  createDefaultContent,
  endOfDayWib,
  onlineEndsAtDay,
  pernikahan,
  templates,
  toWibDate,
  todayWib,
  type AdminOrderPage,
  type DashboardSummary,
  type InvitationDetail,
  type PaymentList,
  type PernikahanContent,
  type PortalContent,
  type PortalInfo,
  type PublicOrder,
} from "@come/shared";
import { access } from "node:fs/promises";
import path from "node:path";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { TEST_UPLOAD_DIR } from "../../../vitest.config";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { cleanupOrphanMedia, resetStarterAssetsForTests } from "../media";
import { syncTemplates } from "../template";
import { MidtransGateway, midtransSignature } from "./gateway";
import { resetOrderChecksForTests, setPaymentGatewayForTests } from "./index";

/** docs/features/16-pemesanan-online.md: checkout, payment, preparation mode and publishing. */

type Agent = ReturnType<typeof request.agent>;

const TEMPLATE = templates[0]!.slug;
const PRICE = 150_000;
const SERVER_KEY = "SB-Mid-server-test-key";
/** syncCategories also makes the demo invitations; these tests count the others. */
const realOnly = { isDemo: false } as const;

/** A new app per test: the checkout limiter (rule 2) starts at 0. */
let app = createApp();

const orderBody = {
  templateSlug: TEMPLATE,
  customerName: "Budi Santoso",
  customerPhone: "0812-3456-7890",
  customerEmail: "",
  agree: true,
};

async function checkout(body: object = orderBody): Promise<string> {
  const res = await request(app).post("/api/public/orders").set("Origin", FRONTEND_ORIGIN).send(body).expect(201);
  return res.body.data.token;
}

async function getOrder(token: string): Promise<PublicOrder> {
  return (await request(app).get(`/api/public/orders/${token}`).expect(200)).body.data;
}

function simulate(token: string, result: string) {
  return request(app).post(`/api/public/orders/${token}/simulate`).set("Origin", FRONTEND_ORIGIN).send({ result });
}

/** A paid mock order: its page shows the portal link and PIN. */
async function paidOrder(): Promise<PublicOrder & { token: string }> {
  const token = await checkout();
  const order: PublicOrder = (await simulate(token, "paid").expect(200)).body.data;
  return { ...order, token };
}

async function adminAgent(): Promise<Agent> {
  await createTestAdmin();
  const agent = request.agent(app);
  await agent
    .post("/api/auth/login")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    .expect(200);
  return agent;
}

/** Logs in to the portal of a paid order; returns the agent and its base path. */
async function customer(order: PublicOrder): Promise<{ agent: Agent; base: string }> {
  const portalToken = new URL(order.access!.portalUrl).pathname.split("/").pop()!;
  const base = `/api/portal/${portalToken}`;
  const agent = request.agent(app);
  await agent.post(`${base}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin: order.access!.pin }).expect(204);
  return { agent, base };
}

function completeContent(eventDate: string) {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  content.cover.data.tanggalUtama = eventDate;
  for (const acara of content.acara.data.items) acara.tanggal = eventDate;
  return content;
}

async function saveCompleteContent(agent: Agent, base: string, eventDate: string): Promise<void> {
  const current: PortalContent = (await agent.get(`${base}/content`).expect(200)).body.data;
  await agent
    .put(`${base}/content`)
    .set("Origin", FRONTEND_ORIGIN)
    .send({ content: completeContent(eventDate), updatedAt: current.updatedAt })
    .expect(200);
}

/** Midtrans with a fake network: Snap gives a token, the Status API answers from `statuses`. */
function fakeMidtrans() {
  const statuses = new Map<string, Record<string, string>>();
  const calls: string[] = [];
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("/snap/v1/transactions")) return Response.json({ token: "snap-token-123" }, { status: 201 });
    const code = decodeURIComponent(url.split("/v2/")[1]!.replace("/status", ""));
    const status = statuses.get(code);
    return status ? Response.json(status) : Response.json({ status_code: "404" }, { status: 404 });
  }) as typeof fetch;
  const gateway = new MidtransGateway({
    serverKey: SERVER_KEY,
    clientKey: "SB-Mid-client-test",
    isProduction: false,
    fetch: fakeFetch,
  });
  setPaymentGatewayForTests(gateway);
  return { statuses, calls };
}

/** A notification body as Midtrans signs it. */
function notification(code: string, transactionStatus: string, grossAmount = `${PRICE}.00`) {
  const statusCode = transactionStatus === "settlement" ? "200" : "201";
  return {
    order_id: code,
    status_code: statusCode,
    gross_amount: grossAmount,
    transaction_status: transactionStatus,
    payment_type: "qris",
    transaction_id: "trx-1",
    settlement_time: "2026-12-11 14:20:05",
    fraud_status: "accept",
    signature_key: midtransSignature(code, statusCode, grossAmount, SERVER_KEY),
  };
}

function notify(body: object) {
  return request(app)
    .post("/api/public/payments/midtrans/notification")
    .set("Content-Type", "application/json")
    .send(body);
}

beforeEach(async () => {
  app = createApp();
  await resetDatabase();
  await syncTemplates();
  await syncCategories();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: PRICE, isActive: true } });
  resetOrderChecksForTests();
});
afterEach(() => setPaymentGatewayForTests(undefined));
afterAll(closeDatabase);

describe("POST /api/public/orders (rules 1–5)", () => {
  it("creates a pending order at the template's price, payable for 24 hours", async () => {
    const before = Date.now();
    const token = await checkout();
    await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 250_000 } });
    const order = await getOrder(token);
    expect(order).toMatchObject({
      status: "PENDING",
      amount: PRICE,
      customerPhone: "6281234567890",
      gateway: "mock",
      snap: null,
      access: null,
    });
    expect(order.code).toMatch(/^DATENGIN-\d{8}-[A-Z0-9]{6}$/);
    const expires = new Date(order.expiresAt).getTime() - before;
    expect(expires).toBeGreaterThanOrEqual(24 * 3600_000 - 1000);
    expect(expires).toBeLessThan(24 * 3600_000 + 60_000);
  });

  it("requires agreeing to the terms and a valid WhatsApp number", async () => {
    const res = await request(app)
      .post("/api/public/orders")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ ...orderBody, agree: false, customerPhone: "123" })
      .expect(422);
    const messages = res.body.error.details.map((detail: { path: string; message: string }) => detail.path);
    expect(messages).toEqual(expect.arrayContaining(["agree", "customerPhone"]));
    expect(JSON.stringify(res.body)).toContain(ORDER_AGREE_REQUIRED_MESSAGE);
  });

  it("refuses a template outside the catalog", async () => {
    await prisma.template.update({ where: { slug: TEMPLATE }, data: { isActive: false } });
    await request(app).post("/api/public/orders").set("Origin", FRONTEND_ORIGIN).send(orderBody).expect(404);
    expect(await prisma.order.count()).toBe(0);
  });

  it("allows 10 orders per hour per IP", async () => {
    for (let i = 0; i < 10; i++) await checkout();
    const res = await request(app)
      .post("/api/public/orders")
      .set("Origin", FRONTEND_ORIGIN)
      .send(orderBody)
      .expect(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });

  it("tells the landing page that online ordering is on", async () => {
    const res = await request(app).get("/api/public/templates").expect(200);
    expect(res.body.data.onlineOrder).toBe(true);
  });
});

describe("mock payments (rule 12)", () => {
  it("makes a DRAF online invitation, its portal and an ONLINE payment once paid", async () => {
    const order = await paidOrder();
    expect(order.status).toBe("PAID");
    expect(order.access!.pin).toMatch(/^\d{6}$/);
    expect(order.access!.portalUrl).toMatch(/\/kelola\/[A-Za-z0-9_-]{24}$/);

    const invitation = await prisma.invitation.findFirstOrThrow({ where: realOnly, include: { payments: true } });
    expect(invitation).toMatchObject({
      status: "DRAFT",
      source: "ONLINE",
      templateSlug: TEMPLATE,
      customerName: "Budi Santoso",
      customerPhone: "6281234567890",
      activatedAt: null,
      endsAt: null,
    });
    expect(invitation.slug).toMatch(/^u-[a-z0-9]{8}$/);
    expect(invitation.payments).toHaveLength(1);
    expect(invitation.payments[0]).toMatchObject({ amount: PRICE, method: "ONLINE", createdById: null });
    expect(invitation.payments[0]!.note).toBe(`Midtrans · simulasi · ${order.code}`);

    // Paying is final: no second invitation.
    const again = await simulate(order.token, "paid").expect(409);
    expect(again.body.error.message).toBe(ORDER_NOT_PENDING_MESSAGE);
    expect(await prisma.invitation.count({ where: realOnly })).toBe(1);
  });

  it.each([
    ["failed", "FAILED"],
    ["expired", "EXPIRED"],
  ])("records a %s payment as %s without an invitation", async (result, status) => {
    const token = await checkout();
    const order: PublicOrder = (await simulate(token, result).expect(200)).body.data;
    expect(order.status).toBe(status);
    expect(await prisma.invitation.count({ where: realOnly })).toBe(0);
  });

  it("expires an unpaid order when its page is opened after the time to pay", async () => {
    const token = await checkout();
    await prisma.order.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await getOrder(token)).status).toBe("EXPIRED");
  });

  it("answers 404 for an unknown order token", async () => {
    await request(app).get("/api/public/orders/AAAAAAAAAAAAAAAAAAAAAAAA").expect(404);
    await request(app).get("/api/public/orders/bad").expect(404);
  });
});

describe("Midtrans notifications (rules 8–11)", () => {
  it("processes a signed, confirmed settlement exactly once", async () => {
    const { statuses } = fakeMidtrans();
    const token = await checkout();
    const pending = await getOrder(token);
    expect(pending.gateway).toBe("midtrans");
    expect(pending.snap).toEqual({ token: "snap-token-123", clientKey: "SB-Mid-client-test", isProduction: false });

    const body = notification(pending.code, "settlement");
    statuses.set(pending.code, body);
    await notify(body).expect(200);
    await notify(body).expect(200);

    const order = await getOrder(token);
    expect(order).toMatchObject({ status: "PAID", paymentType: "qris" });
    expect(order.paidAt).toBe(new Date("2026-12-11T07:20:05.000Z").toISOString());
    expect(await prisma.invitation.count({ where: realOnly })).toBe(1);
    expect(await prisma.payment.count()).toBe(1);
  });

  it("refuses a wrong signature", async () => {
    fakeMidtrans();
    const token = await checkout();
    const { code } = await getOrder(token);
    await notify({ ...notification(code, "settlement"), signature_key: "x".repeat(128) }).expect(403);
    expect((await getOrder(token)).status).toBe("PENDING");
  });

  it("trusts the Status API, not the notification, and checks the amount", async () => {
    const { statuses } = fakeMidtrans();
    const token = await checkout();
    const { code } = await getOrder(token);

    // Signed "settlement", but Midtrans itself still says pending.
    statuses.set(code, notification(code, "pending"));
    await notify(notification(code, "settlement")).expect(200);
    expect((await getOrder(token)).status).toBe("PENDING");

    // Settled, but for another amount.
    statuses.set(code, notification(code, "settlement", "1000.00"));
    await notify(notification(code, "settlement", "1000.00")).expect(200);
    expect((await getOrder(token)).status).toBe("PENDING");
    expect(await prisma.invitation.count({ where: realOnly })).toBe(0);
  });

  it("marks a refund without closing the invitation (rule 16)", async () => {
    const { statuses } = fakeMidtrans();
    const token = await checkout();
    const { code } = await getOrder(token);
    statuses.set(code, notification(code, "settlement"));
    await notify(notification(code, "settlement")).expect(200);
    statuses.set(code, notification(code, "refund"));
    await notify(notification(code, "refund")).expect(200);

    const order = await getOrder(token);
    expect(order.status).toBe("REFUNDED");
    expect(order.access).toBeNull();
    expect((await prisma.invitation.findFirstOrThrow({ where: realOnly })).status).toBe("DRAFT");
  });

  it("acknowledges a notification of an order the gateway does not know", async () => {
    fakeMidtrans();
    await notify(notification("DATENGIN-20261211-TEST00", "settlement")).expect(200);
  });

  it("asks the gateway at most once per 10 seconds from the order page", async () => {
    const { statuses, calls } = fakeMidtrans();
    const token = await checkout();
    const { code } = await getOrder(token);
    const check = () =>
      request(app).post(`/api/public/orders/${token}/check`).set("Origin", FRONTEND_ORIGIN).expect(200);
    await check();
    statuses.set(code, notification(code, "settlement"));
    const second: PublicOrder = (await check()).body.data;
    expect(second.status).toBe("PENDING");
    expect(calls.filter((url) => url.includes("/status"))).toHaveLength(1);
  });

  it("does not offer the simulation buttons' endpoint with Midtrans", async () => {
    fakeMidtrans();
    const token = await checkout();
    await simulate(token, "paid").expect(404);
  });
});

describe("portal preparation mode and publishing (rules 17–19)", () => {
  it("lets the customer prepare content and guests, but not RSVPs or sending", async () => {
    const { agent, base } = await customer(await paidOrder());
    const info: PortalInfo = (await agent.get(base).expect(200)).body.data;
    expect(info).toMatchObject({ effectiveStatus: "DRAF", preparing: true, readOnly: false });
    expect(info.previewUrl).toMatch(/\/preview\//);

    const content: PortalContent = (await agent.get(`${base}/content`).expect(200)).body.data;
    expect(content.readOnly).toBe(false);
    const guest = await agent
      .post(`${base}/guests`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Tamu Satu", phone: "081211112222" })
      .expect(201);

    const rsvps = await agent.get(`${base}/rsvps`).expect(403);
    expect(rsvps.body.error.message).toBe(PORTAL_PREPARING_MESSAGE);
    const message = (await agent.get(`${base}/wa-message`).expect(200)).body.data.message as string;
    await agent.put(`${base}/wa-message`).set("Origin", FRONTEND_ORIGIN).send({ message }).expect(403);
    await agent.post(`${base}/guests/${guest.body.data.id}/sent`).set("Origin", FRONTEND_ORIGIN).expect(403);
  });

  it("publishes once the content is complete, ending 30 days after the event", async () => {
    const order = await paidOrder();
    const { agent, base } = await customer(order);
    const publish = () => agent.post(`${base}/publish`).set("Origin", FRONTEND_ORIGIN);

    const incomplete = await publish().expect(422);
    expect(incomplete.body.error.details.length).toBeGreaterThan(0);

    const eventDate = addDays(todayWib(), 60);
    await saveCompleteContent(agent, base, eventDate);
    const res = await publish().expect(200);
    const expectedEnd = endOfDayWib(onlineEndsAtDay(eventDate, toWibDate(new Date(order.paidAt!))));
    expect(res.body.data.endsAt).toBe(expectedEnd.toISOString());
    expect(res.body.data.endsAt).toBe(endOfDayWib(addDays(eventDate, 30)).toISOString());
    expect(res.body.data.publicUrl).toMatch(/\/u-[a-z0-9]{8}$/);

    const info: PortalInfo = (await agent.get(base).expect(200)).body.data;
    expect(info).toMatchObject({ effectiveStatus: "AKTIF", preparing: false });
    await publish().expect(409);
    // Live now: RSVPs open, the PIN on the order page still works.
    await agent.get(`${base}/rsvps`).expect(200);
  });

  it("starts from the starter content with its own copies of the example images (rule 13a)", async () => {
    const order = await paidOrder();
    const invitation = await prisma.invitation.findFirstOrThrow({ where: realOnly, include: { media: true } });
    const content = invitation.content as unknown as PernikahanContent;
    const keys = pernikahan.starter!.imageKeys;

    // Every example image is a media row of THIS invitation, with its file in UPLOAD_DIR.
    expect(invitation.media).toHaveLength(keys.length);
    for (const media of invitation.media) {
      expect(media).toMatchObject({ uploadedById: null, uploadedVia: "ADMIN" });
      await expect(access(path.join(TEST_UPLOAD_DIR, media.path))).resolves.toBeUndefined();
    }
    const ids = new Set(invitation.media.map((media) => media.id));
    expect(new Set(collectMediaIds(content))).toEqual(ids);
    const cover = invitation.media.find((media) => media.id === content.cover.data.foto!.mediaId)!;
    expect(cover.ogPath).toMatch(/-og\.jpg$/);
    expect(content.amplop.data.rekening[0]!.namaBank).toBe("Bank Contoh");
    expect(invitation.title).toBe("");

    // Names and dates are all the customer fills in before publishing.
    const { agent, base } = await customer(order);
    const publish = () => agent.post(`${base}/publish`).set("Origin", FRONTEND_ORIGIN);
    const incomplete = await publish().expect(422);
    expect((incomplete.body.error.details as { path: string }[]).map((detail) => detail.path).sort()).toEqual(
      [
        "acara.items.0.tanggal",
        "acara.items.1.tanggal",
        "cover.tanggalUtama",
        "mempelai.pria.namaLengkap",
        "mempelai.pria.namaPanggilan",
        "mempelai.wanita.namaLengkap",
        "mempelai.wanita.namaPanggilan",
      ],
    );

    const current: PortalContent = (await agent.get(`${base}/content`).expect(200)).body.data;
    const filled = structuredClone(current.content) as PernikahanContent;
    const eventDate = addDays(todayWib(), 60);
    filled.cover.data.tanggalUtama = eventDate;
    for (const acara of filled.acara.data.items) acara.tanggal = eventDate;
    Object.assign(filled.mempelai.data.pria, { namaLengkap: "Budi Santoso", namaPanggilan: "Budi" });
    Object.assign(filled.mempelai.data.wanita, { namaLengkap: "Ani Lestari", namaPanggilan: "Ani" });
    await agent
      .put(`${base}/content`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ content: filled, updatedAt: current.updatedAt })
      .expect(200);
    await publish().expect(200);
  });

  it("gives every invitation its own copies: removing them from one never touches another", async () => {
    const orderA = await paidOrder();
    await paidOrder(); // B: deleted by the admin below
    await paidOrder(); // C: left as it is
    const rows = await prisma.invitation.findMany({ where: realOnly, include: { media: true }, orderBy: { createdAt: "asc" } });
    const [a, b, c] = rows as [(typeof rows)[number], (typeof rows)[number], (typeof rows)[number]];
    const filesOf = (row: typeof a) => row.media.flatMap((media) => [media.path, ...(media.ogPath ? [media.ogPath] : [])]);
    const exists = (file: string) =>
      access(path.join(TEST_UPLOAD_DIR, file)).then(
        () => true,
        () => false,
      );

    // Different rows and different files: no media id or path is shared between invitations.
    const allIds = rows.flatMap((row) => row.media.map((media) => media.id));
    const allFiles = rows.flatMap(filesOf);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(new Set(allFiles).size).toBe(allFiles.length);

    // A: the customer removes every example image ("Hapus") and saves; a day later the cleanup runs.
    const { agent, base } = await customer(orderA);
    const current: PortalContent = (await agent.get(`${base}/content`).expect(200)).body.data;
    const withoutImages = structuredClone(current.content) as PernikahanContent;
    withoutImages.cover.data.foto = null;
    withoutImages.mempelai.data.pria.foto = null;
    withoutImages.mempelai.data.wanita.foto = null;
    withoutImages.galeri.data.foto = [];
    for (const story of withoutImages.love_story.data.items) story.foto = null;
    await agent
      .put(`${base}/content`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ content: withoutImages, updatedAt: current.updatedAt })
      .expect(200);
    const result = await cleanupOrphanMedia(new Date(Date.now() + 25 * 60 * 60 * 1000));
    expect(result.deletedMedia).toBe(a.media.length);

    // B: deleted by the admin (files go with it).
    const admin = await adminAgent();
    await admin
      .delete(`/api/admin/invitations/${b.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ confirmSlug: b.slug })
      .expect(204);

    for (const file of [...filesOf(a), ...filesOf(b)]) expect(await exists(file), file).toBe(false);
    // C keeps every row and file, and its content still points to them.
    expect(await prisma.media.count({ where: { invitationId: c.id } })).toBe(c.media.length);
    for (const file of filesOf(c)) expect(await exists(file), file).toBe(true);
    const cContent = (await prisma.invitation.findUniqueOrThrow({ where: { id: c.id } })).content;
    expect(new Set(collectMediaIds(cContent))).toEqual(new Set(c.media.map((media) => media.id)));
    // The originals in assets/ are never touched, so the next order still gets its images.
    await paidOrder();
    const next = await prisma.invitation.findFirstOrThrow({ where: realOnly, orderBy: { createdAt: "desc" }, include: { media: true } });
    expect(next.media).toHaveLength(pernikahan.starter!.imageKeys.length);
  });

  it("starts from the empty default content when the example images cannot be read", async () => {
    const original = pernikahan.starter!.imageKeys;
    Object.assign(pernikahan.starter!, { imageKeys: [...original, "tidak-ada"] });
    resetStarterAssetsForTests();
    try {
      await paidOrder();
    } finally {
      Object.assign(pernikahan.starter!, { imageKeys: original });
      resetStarterAssetsForTests();
    }
    const invitation = await prisma.invitation.findFirstOrThrow({ where: realOnly, include: { media: true } });
    expect(invitation.media).toHaveLength(0);
    expect(invitation.content).toEqual(createDefaultContent(pernikahan));
  });

  it("refuses to publish when the event is long past", async () => {
    const { agent, base } = await customer(await paidOrder());
    await saveCompleteContent(agent, base, addDays(todayWib(), -40));
    const res = await agent.post(`${base}/publish`).set("Origin", FRONTEND_ORIGIN).expect(422);
    expect(res.body.error.message).toBe(PUBLISH_EVENT_PASSED_MESSAGE);
  });

  it("keeps the customer's PIN when the admin activates an online draft", async () => {
    const order = await paidOrder();
    const admin = await adminAgent();
    const { agent, base } = await customer(order);
    await saveCompleteContent(agent, base, addDays(todayWib(), 60));
    const invitation = await prisma.invitation.findFirstOrThrow({ where: realOnly });
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { endsAt: endOfDayWib(addDays(todayWib(), 90)) },
    });
    const res = await admin
      .post(`/api/admin/invitations/${invitation.id}/activate`)
      .set("Origin", FRONTEND_ORIGIN)
      .expect(200);
    expect(res.body.data.pin).toBe(order.access!.pin);
    expect((await getOrder(order.token)).access!.pin).toBe(order.access!.pin);
  });
});

describe("admin views (rules 14, 21–23)", () => {
  it("lists orders, marks online invitations and locks their payment", async () => {
    const order = await paidOrder();
    await checkout({ ...orderBody, customerName: "Sinta" });
    const admin = await adminAgent();

    const page: AdminOrderPage = (await admin.get("/api/admin/orders").expect(200)).body.data;
    expect(page.total).toBe(2);
    const paid = (await admin.get("/api/admin/orders?status=PAID").expect(200)).body.data as AdminOrderPage;
    expect(paid.items).toHaveLength(1);
    expect(paid.items[0]!.invitation).not.toBeNull();
    const found = (await admin.get(`/api/admin/orders?q=${order.code}`).expect(200)).body.data as AdminOrderPage;
    expect(found.items.map((item) => item.code)).toEqual([order.code]);

    const id = paid.items[0]!.invitation!.id;
    const online = (await admin.get("/api/admin/invitations?source=ONLINE").expect(200)).body.data;
    expect(online.items.map((item: { id: string; source: string }) => [item.id, item.source])).toEqual([
      [id, "ONLINE"],
    ]);
    const detail: InvitationDetail = (await admin.get(`/api/admin/invitations/${id}`).expect(200)).body.data;
    expect(detail).toMatchObject({ source: "ONLINE", order: { code: order.code, status: "PAID" } });

    const payments: PaymentList = (await admin.get(`/api/admin/invitations/${id}/payments`).expect(200)).body.data;
    const payment = payments.items[0]!;
    expect(payment).toMatchObject({ method: "ONLINE", locked: true, orderCode: order.code });
    const del = await admin
      .delete(`/api/admin/invitations/${id}/payments/${payment.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .expect(409);
    expect(del.body.error.message).toBe(ONLINE_PAYMENT_LOCKED_MESSAGE);
    await admin
      .put(`/api/admin/invitations/${id}/payments/${payment.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ amount: 1, paidAt: todayWib(), method: "TUNAI", note: null, proofMediaId: null })
      .expect(409);
  });

  it("shows paid online invitations not published after 7 days on the dashboard", async () => {
    await paidOrder();
    const admin = await adminAgent();
    const summary = async (): Promise<DashboardSummary> =>
      (await admin.get("/api/admin/dashboard/summary").expect(200)).body.data;
    expect((await summary()).paidNotPublished.total).toBe(0);

    await prisma.order.updateMany({ data: { paidAt: new Date(Date.now() - 8 * 24 * 3600_000) } });
    const later = await summary();
    expect(later.paidNotPublished.total).toBe(1);
    expect(later.paidNotPublished.items[0]).toMatchObject({
      customerName: "Budi Santoso",
      customerPhone: "6281234567890",
    });
    expect(later.revenueThisMonth.count).toBeGreaterThanOrEqual(0);
  });
});
