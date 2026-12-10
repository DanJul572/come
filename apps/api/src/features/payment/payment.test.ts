import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  MEDIA_NOT_FOUND_MESSAGE,
  PAYMENT_AMOUNT_MIN_MESSAGE,
  PAYMENT_NOT_FOUND_MESSAGE,
  PAYMENT_PAID_AT_FUTURE_MESSAGE,
  templates,
  todayWib,
  type InvitationDetail,
  type MediaUpload,
  type PaymentItem,
  type PaymentList,
} from "@come/shared";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { encryptPin } from "../../shared/lib/crypto";
import { config } from "../../shared/lib/config";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { cleanupOrphanMedia } from "../media";
import { syncTemplates } from "../template";
import { paymentService } from "./payment.service";

type Agent = ReturnType<typeof request.agent>;

const HOUR_MS = 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;
const PRICE = 150_000;

async function loggedInAgent(): Promise<Agent> {
  await createTestAdmin();
  const agent = request.agent(createApp());
  await agent
    .post("/api/auth/login")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    .expect(200);
  return agent;
}

async function createInvitation(agent: Agent, slug = "budi-ani"): Promise<InvitationDetail> {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  return res.body.data;
}

async function uploadImage(agent: Agent, invitationId: string): Promise<MediaUpload> {
  const file = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#336699" } })
    .jpeg()
    .toBuffer();
  const res = await agent
    .post("/api/admin/media")
    .set("Origin", FRONTEND_ORIGIN)
    .field("invitationId", invitationId)
    .attach("file", file, { filename: "bukti.jpg", contentType: "image/jpeg" })
    .expect(201);
  return res.body.data;
}

const url = (invitationId: string, paymentId?: string) =>
  `/api/admin/invitations/${invitationId}/payments${paymentId ? `/${paymentId}` : ""}`;

const valid = { amount: PRICE, paidAt: "2026-12-08", method: "TRANSFER" };

function post(agent: Agent, invitationId: string, body: object) {
  return agent.post(url(invitationId)).set("Origin", FRONTEND_ORIGIN).send(body);
}

function put(agent: Agent, invitationId: string, paymentId: string, body: object) {
  return agent.put(url(invitationId, paymentId)).set("Origin", FRONTEND_ORIGIN).send(body);
}

function del(agent: Agent, invitationId: string, paymentId: string) {
  return agent.delete(url(invitationId, paymentId)).set("Origin", FRONTEND_ORIGIN);
}

async function record(agent: Agent, invitationId: string, body: object = {}): Promise<PaymentItem> {
  return (await post(agent, invitationId, { ...valid, ...body }).expect(201)).body.data;
}

async function list(agent: Agent, invitationId: string): Promise<PaymentList> {
  return (await agent.get(url(invitationId)).expect(200)).body.data;
}

async function detail(agent: Agent, invitationId: string): Promise<InvitationDetail> {
  return (await agent.get(`/api/admin/invitations/${invitationId}`).expect(200)).body.data;
}

beforeEach(async () => {
  await resetDatabase();
  await mkdir(config.uploadDir, { recursive: true });
  await syncCategories();
  await syncTemplates();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: PRICE, isActive: true } });
});

afterAll(closeDatabase);

describe("payment endpoints", () => {
  it("are admin-only", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await request(createApp()).get(url(invitation.id)).expect(401);
  });
});

describe("recording payments", () => {
  it("records several payments and lists them newest first with the total and template price (rule 1)", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const dp = await record(agent, invitation.id, { amount: 50_000, paidAt: "2026-11-20", note: "  DP  " });
    const lunas = await record(agent, invitation.id, { amount: 100_000, paidAt: "2026-12-01", method: "TUNAI" });

    expect(dp).toMatchObject({
      amount: 50_000,
      paidAt: "2026-11-20",
      method: "TRANSFER",
      note: "DP",
      proof: null,
      createdByName: TEST_ADMIN.name,
    });
    const result = await list(agent, invitation.id);
    expect(result.items.map((item) => item.id)).toEqual([lunas.id, dp.id]);
    expect(result).toMatchObject({ total: 150_000, count: 2, templatePrice: PRICE });
  });

  it("refuses a zero amount and a day after today in WIB, per field (rule 2–3)", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const tomorrow = new Date(Date.now() + 24 * HOUR_MS);

    const zero = await post(agent, invitation.id, { ...valid, amount: 0 }).expect(422);
    const future = await post(agent, invitation.id, { ...valid, paidAt: todayWib(tomorrow) }).expect(422);

    expect(zero.body.error.details).toEqual([{ path: "amount", message: PAYMENT_AMOUNT_MIN_MESSAGE }]);
    expect(future.body.error.details).toEqual([{ path: "paidAt", message: PAYMENT_PAID_AT_FUTURE_MESSAGE }]);
    await post(agent, invitation.id, { ...valid, paidAt: todayWib() }).expect(201);
  });

  it("is allowed in every status, but not for the demo invitation (rule 8)", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await prisma.invitation.update({ where: { id: invitation.id }, data: { status: "INACTIVE" } });
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });

    await record(agent, invitation.id);
    await post(agent, demo.id, valid).expect(404);
    await agent.get(url(demo.id)).expect(404);
    await agent.get(url("019b0000-0000-7000-8000-000000000000")).expect(404);
    await agent.get(url("bukan-uuid")).expect(404);
  });

  it("counts the payments in the invitation detail without changing its version (rules 10, 13)", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    expect(invitation.paymentCount).toBe(0);

    const payment = await record(agent, invitation.id);
    await put(agent, invitation.id, payment.id, { ...valid, amount: 75_000 }).expect(200);
    await record(agent, invitation.id);

    const after = await detail(agent, invitation.id);
    expect(after.paymentCount).toBe(2);
    expect(after.updatedAt).toBe(invitation.updatedAt);
  });
});

describe("proof images (rules 6–7)", () => {
  it("accepts an image of the same invitation and returns its url", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const image = await uploadImage(agent, invitation.id);

    const payment = await record(agent, invitation.id, { proofMediaId: image.id });

    expect(payment.proof).toEqual({ mediaId: image.id, url: image.url });
  });

  it("refuses an image of another invitation or one that does not exist", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const other = await createInvitation(agent, "rudi-sari");
    const foreign = await uploadImage(agent, other.id);

    for (const proofMediaId of [foreign.id, "019b0000-0000-7000-8000-000000000000"]) {
      const res = await post(agent, invitation.id, { ...valid, proofMediaId }).expect(422);
      expect(res.body.error.details).toEqual([{ path: "proofMediaId", message: MEDIA_NOT_FOUND_MESSAGE }]);
    }
    expect(await prisma.payment.count()).toBe(0);
  });

  it("keeps a proof in use through the orphan cleanup, and removes one that was replaced", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const first = await uploadImage(agent, invitation.id);
    const second = await uploadImage(agent, invitation.id);
    const payment = await record(agent, invitation.id, { proofMediaId: first.id });
    await put(agent, invitation.id, payment.id, { ...valid, proofMediaId: second.id }).expect(200);
    const old = new Date(Date.now() - 48 * HOUR_MS);
    await prisma.media.updateMany({ data: { createdAt: old } });

    const result = await cleanupOrphanMedia();

    expect(result.deletedMedia).toBe(1);
    expect((await prisma.media.findMany({ select: { id: true } })).map((row) => row.id)).toEqual([second.id]);
    expect(existsSync(path.join(config.uploadDir, second.url.replace(/^\/uploads\//, "")))).toBe(true);
  });

  it("lets the database refuse deleting a proof in use, while deleting the invitation still works", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const image = await uploadImage(agent, invitation.id);
    await record(agent, invitation.id, { proofMediaId: image.id });

    await expect(prisma.media.delete({ where: { id: image.id } })).rejects.toThrow();

    await agent
      .delete(`/api/admin/invitations/${invitation.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ confirmSlug: invitation.slug })
      .expect(204);
    expect(await prisma.payment.count()).toBe(0);
    expect(await prisma.media.count()).toBe(0);
  });

  it("empties the proof and the note when null is sent", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const image = await uploadImage(agent, invitation.id);
    const payment = await record(agent, invitation.id, { proofMediaId: image.id, note: "DP" });

    const res = await put(agent, invitation.id, payment.id, { ...valid, proofMediaId: null, note: null }).expect(200);

    expect(res.body.data).toMatchObject({ proof: null, note: null });
  });
});

describe("changing and deleting (rule 12)", () => {
  it("changes a payment and answers 404 for an unknown, malformed or foreign payment id", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const other = await createInvitation(agent, "rudi-sari");
    const payment = await record(agent, invitation.id);
    const foreign = await record(agent, other.id);

    const res = await put(agent, invitation.id, payment.id, {
      amount: 120_000,
      paidAt: "2026-12-02",
      method: "LAINNYA",
      note: "QRIS",
    }).expect(200);

    expect(res.body.data).toMatchObject({ amount: 120_000, paidAt: "2026-12-02", method: "LAINNYA", note: "QRIS" });
    const missing = await put(agent, invitation.id, "019b0000-0000-7000-8000-000000000000", valid).expect(404);
    expect(missing.body.error.message).toBe(PAYMENT_NOT_FOUND_MESSAGE);
    await put(agent, invitation.id, "bukan-uuid", valid).expect(404);
    await put(agent, invitation.id, foreign.id, valid).expect(404);
    await del(agent, invitation.id, foreign.id).expect(404);
  });

  it("deletes a payment once", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const payment = await record(agent, invitation.id);

    await del(agent, invitation.id, payment.id).expect(204);
    await del(agent, invitation.id, payment.id).expect(404);
    expect((await list(agent, invitation.id)).count).toBe(0);
  });
});

describe("revenueOfMonth (rule 14)", () => {
  it("sums the payments paid in that calendar month, without demo invitations", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await record(agent, invitation.id, { amount: 100_000, paidAt: "2026-11-30" });
    await record(agent, invitation.id, { amount: 150_000, paidAt: "2026-12-01" });
    await record(agent, invitation.id, { amount: 50_000, paidAt: "2026-12-08" });
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await prisma.payment.create({
      data: { invitationId: demo.id, amount: 999_000, paidAt: new Date("2026-12-05T00:00:00Z"), method: "TUNAI" },
    });

    expect(await paymentService.revenueOfMonth(2026, 12)).toEqual({ amount: 200_000, count: 2 });
    expect(await paymentService.revenueOfMonth(2026, 11)).toEqual({ amount: 100_000, count: 1 });
    expect(await paymentService.revenueOfMonth(2026, 10)).toEqual({ amount: 0, count: 0 });
  });
});

describe("outside the admin API (rule 15)", () => {
  it("a logged-in customer cannot read payments through the portal", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await record(agent, invitation.id);
    const token = "AAAAAAAAAAAAAAAAAAAAAAAA";
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACTIVE",
        activatedAt: new Date(),
        endsAt: new Date(Date.now() + 30 * 24 * HOUR_MS),
        portalToken: token,
        portalPinEncrypted: encryptPin("042719"),
      },
    });
    const customer = request.agent(createApp());
    await customer.post(`/api/portal/${token}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin: "042719" }).expect(204);

    await customer.get(`/api/portal/${token}/payments`).expect(404);
    const info = await customer.get(`/api/portal/${token}`).expect(200);
    expect(JSON.stringify(info.body)).not.toMatch(/payment|amount|price/i);
  });
});
