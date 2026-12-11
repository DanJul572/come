import {
  PORTAL_CLOSED_MESSAGE,
  PORTAL_LOCKED_ALL_IPS_MESSAGE,
  PORTAL_SESSION_MAX_AGE_MS,
  pernikahan,
  templates,
  type InvitationDetail,
  type PortalInfo,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { encryptPin } from "../../shared/lib/crypto";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { ensureDemoInvitations } from "../invitation";
import { syncTemplates } from "../template";
import { PORTAL_COOKIE, encodePortalSession } from "./portal.cookie";
import { ALL_IPS, portalService } from "./portal.service";

type Agent = ReturnType<typeof request.agent>;

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const TEMPLATE = templates[0]!.slug;
const PIN = "042719";
const TOKEN_A = "AAAAAAAAAAAAAAAAAAAAAAAA";
const TOKEN_B = "BBBBBBBBBBBBBBBBBBBBBBBB";

async function adminAgent(): Promise<Agent> {
  await createTestAdmin();
  const agent = request.agent(createApp());
  await agent
    .post("/api/auth/login")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    .expect(200);
  return agent;
}

/** An ACTIVE invitation with a portal (token + PIN), as after the first activation. */
async function portalInvitation(
  admin: Agent,
  token = TOKEN_A,
  slug = "budi-ani",
  data: Prisma.InvitationUpdateInput = {},
): Promise<string> {
  const res = await admin
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  const content = pernikahan.demoContent;
  await prisma.invitation.update({
    where: { id: created.id },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
      title: pernikahan.getTitle(content),
      eventDate: new Date(`${pernikahan.getEventDate(content)}T00:00:00.000Z`),
      status: "ACTIVE",
      activatedAt: new Date(),
      endsAt: new Date(Date.now() + 30 * DAY_MS),
      portalToken: token,
      portalPinEncrypted: encryptPin(PIN),
      ...data,
    },
  });
  return created.id;
}

const base = (token: string) => `/api/portal/${token}`;

function login(agent: Agent, pin: string, token = TOKEN_A) {
  return agent.post(`${base(token)}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin });
}

async function customerAgent(token = TOKEN_A): Promise<Agent> {
  const agent = request.agent(createApp());
  await login(agent, PIN, token).expect(204);
  return agent;
}

async function serviceError(promise: Promise<unknown>): Promise<AppError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error("expected an AppError");
}

beforeEach(async () => {
  await resetDatabase();
  await syncTemplates();
  await syncCategories();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("POST /api/portal/:token/login", () => {
  it("sets an httpOnly cookie for this portal's API only, and opens the portal", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const agent = request.agent(createApp());

    const res = await login(agent, PIN).expect(204);
    const cookie = res.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toMatch(new RegExp(`^${PORTAL_COOKIE}=`));
    expect(cookie).toContain(`Path=/api/portal/${TOKEN_A}`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toMatch(/Max-Age=2592000/);

    const info = await agent.get(base(TOKEN_A)).expect(200);
    expect(info.headers["cache-control"]).toBe("no-store");
    const data: PortalInfo = info.body.data;
    expect(data).toEqual({
      title: pernikahan.getTitle(pernikahan.demoContent),
      publicUrl: "http://localhost:3000/budi-ani",
      effectiveStatus: "AKTIF",
      endsAt: expect.any(String),
      eventDate: pernikahan.getEventDate(pernikahan.demoContent),
      readOnly: false,
      preparing: false,
      previewUrl: expect.stringMatching(/^http:\/\/localhost:3000\/preview\//),
    });
  });

  it("counts wrong PINs and locks the IP on the fifth, even for the right PIN", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const agent = request.agent(createApp());

    for (const remaining of [4, 3, 2, 1]) {
      const res = await login(agent, "111111").expect(401);
      expect(res.body.error).toMatchObject({ code: "INVALID_PIN", meta: { remainingAttempts: remaining } });
      expect(res.body.error.message).toBe(`PIN salah, sisa ${remaining} percobaan.`);
    }
    const fifth = await login(agent, "111111").expect(429);
    expect(fifth.body.error.code).toBe("LOCKED");
    const lockedUntil = new Date(fifth.body.error.meta.lockedUntil).getTime();
    expect(lockedUntil - Date.now()).toBeGreaterThan(14 * MINUTE_MS);

    const right = await login(agent, PIN).expect(429);
    expect(right.headers["set-cookie"]).toBeUndefined();
  });

  it("does not check or count a malformed PIN", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const agent = request.agent(createApp());
    for (const pin of ["12345", "1234567", "abcdef", 123456]) {
      const res = await agent.post(`${base(TOKEN_A)}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin }).expect(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect(await prisma.portalLockout.count({ where: { invitationId: id } })).toBe(0);
  });

  it("is closed for a draft or inactive invitation, without counting", async () => {
    const admin = await adminAgent();
    const draft = await portalInvitation(admin, TOKEN_A, "budi-ani", { status: "DRAFT" });
    await portalInvitation(admin, TOKEN_B, "rina-dodi", { status: "INACTIVE" });
    const agent = request.agent(createApp());
    for (const token of [TOKEN_A, TOKEN_B]) {
      const res = await login(agent, "111111", token).expect(403);
      expect(res.body.error).toMatchObject({ code: "PORTAL_CLOSED", message: PORTAL_CLOSED_MESSAGE });
      await agent.get(base(token)).expect(403);
    }
    expect(await prisma.portalLockout.count({ where: { invitationId: draft } })).toBe(0);
  });

  it("answers 404 for an unknown or malformed token", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const agent = request.agent(createApp());
    await login(agent, PIN, "CCCCCCCCCCCCCCCCCCCCCCCC").expect(404);
    await login(agent, PIN, "short").expect(404);
    await agent.get(base("not;a;token")).expect(404);
  });

  it("rejects a login from another site", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    await request(createApp())
      .post(`${base(TOKEN_A)}/login`)
      .set("Origin", "https://evil.example")
      .send({ pin: PIN })
      .expect(403);
  });
});

describe("lockout rules (portalService.login)", () => {
  const IP = "203.0.113.7";

  it("unlocks after 15 minutes with 5 new attempts, and keeps other IPs out of it", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const start = new Date();
    for (let i = 0; i < 5; i++) await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, IP, start));

    const otherIp = await portalService.login(TOKEN_A, { pin: PIN }, "198.51.100.1", start);
    expect(otherIp.pinVersion).toBe(1);
    expect(await serviceError(portalService.login(TOKEN_A, { pin: PIN }, IP, start))).toMatchObject({ code: "LOCKED" });

    const later = new Date(start.getTime() + 15 * MINUTE_MS + 1000);
    const wrong = await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, IP, later));
    expect(wrong.meta).toEqual({ remainingAttempts: 4 });
    await expect(portalService.login(TOKEN_A, { pin: PIN }, IP, later)).resolves.toMatchObject({ pinVersion: 1 });
  });

  it("forgets failures older than 15 minutes and resets the count after the right PIN", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const start = new Date();
    for (let i = 0; i < 4; i++) await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, IP, start));

    const later = new Date(start.getTime() + 16 * MINUTE_MS);
    const wrong = await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, IP, later));
    expect(wrong.meta).toEqual({ remainingAttempts: 4 });

    await portalService.login(TOKEN_A, { pin: PIN }, IP, later);
    const row = await prisma.portalLockout.findUnique({ where: { invitationId_ip: { invitationId: id, ip: IP } } });
    expect(row).toBeNull();
  });

  it("closes the login of the invitation for an hour after 50 wrong PINs from many IPs", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const now = new Date();
    let last: AppError | undefined;
    for (let i = 0; i < 50; i++) {
      last = await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, `10.0.${i}.1`, now));
    }
    expect(last).toMatchObject({ code: "LOCKED", message: PORTAL_LOCKED_ALL_IPS_MESSAGE });

    const fresh = await serviceError(portalService.login(TOKEN_A, { pin: PIN }, "10.9.9.9", now));
    expect(fresh).toMatchObject({ code: "LOCKED", message: PORTAL_LOCKED_ALL_IPS_MESSAGE });
    const hourLater = new Date(now.getTime() + 61 * MINUTE_MS);
    await expect(portalService.login(TOKEN_A, { pin: PIN }, "10.9.9.9", hourLater)).resolves.toBeDefined();
  });

  it("does not let parallel wrong PINs past the limit", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const now = new Date();
    const results = await Promise.all(
      Array.from({ length: 8 }, () => serviceError(portalService.login(TOKEN_A, { pin: "111111" }, IP, now))),
    );
    expect(results.filter((error) => error.code === "INVALID_PIN")).toHaveLength(4);
    expect(results.filter((error) => error.code === "LOCKED")).toHaveLength(4);
    const row = await prisma.portalLockout.findUnique({ where: { invitationId_ip: { invitationId: id, ip: IP } } });
    expect(row?.failedCount).toBe(5);
    const all = await prisma.portalLockout.findUnique({ where: { invitationId_ip: { invitationId: id, ip: ALL_IPS } } });
    expect(all?.failedCount).toBe(5);
  });
});

describe("portal session", () => {
  it("is refused without a cookie, after logout, and for another invitation's token", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    await portalInvitation(admin, TOKEN_B, "rina-dodi");
    await request(createApp()).get(base(TOKEN_A)).expect(401);

    const agent = await customerAgent(TOKEN_A);
    const cookie = (await login(request.agent(createApp()), PIN, TOKEN_A)).headers["set-cookie"]![0]!.split(";")[0]!;
    const res = await request(createApp()).get(base(TOKEN_B)).set("Cookie", cookie).expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
    await request(createApp()).get(`${base(TOKEN_B)}/guests`).set("Cookie", cookie).expect(401);

    await agent.post(`${base(TOKEN_A)}/logout`).set("Origin", FRONTEND_ORIGIN).expect(204);
    await agent.get(base(TOKEN_A)).expect(401);
  });

  it("renews a cookie older than a day and refuses one older than 30 days", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const value = (issuedAt: number) => `${PORTAL_COOKIE}=${encodePortalSession({ invitationId: id, pinVersion: 1, issuedAt })}`;

    const fresh = await request(createApp()).get(base(TOKEN_A)).set("Cookie", value(Date.now() - 60_000)).expect(200);
    expect(fresh.headers["set-cookie"]).toBeUndefined();
    const old = await request(createApp()).get(base(TOKEN_A)).set("Cookie", value(Date.now() - 2 * DAY_MS)).expect(200);
    expect(old.headers["set-cookie"]?.[0]).toMatch(new RegExp(`^${PORTAL_COOKIE}=`));
    await request(createApp())
      .get(base(TOKEN_A))
      .set("Cookie", value(Date.now() - PORTAL_SESSION_MAX_AGE_MS - 60_000))
      .expect(401);
  });

  it("refuses a tampered cookie", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const good = encodePortalSession({ invitationId: id, pinVersion: 1, issuedAt: Date.now() });
    const [payload, signature] = good.split(".");
    const forged = Buffer.from(JSON.stringify({ i: id, v: 2, t: Date.now() })).toString("base64url");
    for (const bad of [`${forged}.${signature}`, `${payload}.x${signature}`, payload!]) {
      await request(createApp()).get(base(TOKEN_A)).set("Cookie", `${PORTAL_COOKIE}=${bad}`).expect(401);
    }
  });

  it("closes an open session when the invitation is deactivated", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const agent = await customerAgent();
    await prisma.invitation.update({ where: { id }, data: { status: "INACTIVE" } });
    const res = await agent.get(`${base(TOKEN_A)}/guests`).expect(403);
    expect(res.body.error.code).toBe("PORTAL_CLOSED");
  });
});

describe("portal routes of the guest, WhatsApp and RSVP features", () => {
  it("lets the customer manage guests, the message and sending while AKTIF", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const agent = await customerAgent();

    const created = await agent
      .post(`${base(TOKEN_A)}/guests`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Pak Ahmad", phone: "081234567890" })
      .expect(201);
    expect(created.body.data.source).toBe("CUSTOMER");
    const guestId: string = created.body.data.id;

    const list = await agent.get(`${base(TOKEN_A)}/guests`).expect(200);
    expect(list.body.data.counts.total).toBe(1);
    await agent.get(`${base(TOKEN_A)}/guests/import-template.csv`).expect(200);

    await agent
      .put(`${base(TOKEN_A)}/wa-message`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ message: "Halo {nama_tamu}: {link_undangan}" })
      .expect(200);
    const sent = await agent.post(`${base(TOKEN_A)}/guests/${guestId}/sent`).set("Origin", FRONTEND_ORIGIN).expect(200);
    expect(sent.body.data.sentAt).not.toBeNull();

    await prisma.rsvp.create({ data: { invitationId: id, name: "Tamu", attendance: "HADIR", pax: 2 } });
    const summary = await agent.get(`${base(TOKEN_A)}/rsvps/summary`).expect(200);
    expect(summary.body.data.total).toBe(1);
    const csv = await agent.get(`${base(TOKEN_A)}/rsvps/export.csv`).expect(200);
    expect(csv.headers["content-type"]).toContain("text/csv");

    const rsvps = await agent.get(`${base(TOKEN_A)}/rsvps`).expect(200);
    const rsvpId: string = rsvps.body.data.items[0].id;
    await agent.delete(`${base(TOKEN_A)}/rsvps/${rsvpId}`).set("Origin", FRONTEND_ORIGIN).expect(404);
    expect(await prisma.rsvp.count({ where: { invitationId: id } })).toBe(1);
  });

  it("only shows data of an ended invitation", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin, TOKEN_A, "budi-ani", { endsAt: new Date(Date.now() - DAY_MS) });
    const guest = await prisma.guest.create({
      data: { invitationId: id, name: "Pak Ahmad", phone: "6281234567890", code: "k7x2p9", source: "ADMIN" },
    });
    const agent = await customerAgent();

    const info = await agent.get(base(TOKEN_A)).expect(200);
    expect(info.body.data).toMatchObject({ effectiveStatus: "BERAKHIR", readOnly: true });
    await agent.get(`${base(TOKEN_A)}/guests`).expect(200);
    await agent.get(`${base(TOKEN_A)}/wa-message`).expect(200);
    await agent.get(`${base(TOKEN_A)}/rsvps`).expect(200);

    const writes = [
      agent.post(`${base(TOKEN_A)}/guests`).set("Origin", FRONTEND_ORIGIN).send({ name: "B", phone: "081298765432" }),
      agent.put(`${base(TOKEN_A)}/guests/${guest.id}`).set("Origin", FRONTEND_ORIGIN).send({ name: "B", phone: "081298765432" }),
      agent.delete(`${base(TOKEN_A)}/guests/${guest.id}`).set("Origin", FRONTEND_ORIGIN),
      agent.put(`${base(TOKEN_A)}/wa-message`).set("Origin", FRONTEND_ORIGIN).send({ message: "{link_undangan}" }),
      agent.post(`${base(TOKEN_A)}/guests/${guest.id}/sent`).set("Origin", FRONTEND_ORIGIN),
    ];
    for (const write of writes) expect((await write).status).toBe(403);
  });

  it("never reaches another invitation's guests", async () => {
    const admin = await adminAgent();
    await portalInvitation(admin);
    const other = await portalInvitation(admin, TOKEN_B, "rina-dodi");
    const guest = await prisma.guest.create({
      data: { invitationId: other, name: "Bu Rina", phone: "6281234567890", code: "q1w2e3", source: "ADMIN" },
    });
    const agent = await customerAgent(TOKEN_A);
    await agent.post(`${base(TOKEN_A)}/guests/${guest.id}/sent`).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.delete(`${base(TOKEN_A)}/guests/${guest.id}`).set("Origin", FRONTEND_ORIGIN).expect(404);
    expect(await prisma.guest.count({ where: { invitationId: other } })).toBe(1);
  });

  it("does not change updated_at when the message is saved", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const before = (await prisma.invitation.findUniqueOrThrow({ where: { id } })).updatedAt;
    const agent = await customerAgent();
    await agent
      .put(`${base(TOKEN_A)}/wa-message`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ message: "Halo {nama_tamu}: {link_undangan}" })
      .expect(200);
    await admin.delete(`/api/admin/invitations/${id}/wa-message`).set("Origin", FRONTEND_ORIGIN).expect(200);
    const after = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(after.updatedAt.getTime()).toBe(before.getTime());
    expect(after.waMessage).toBeNull();
  });
});

describe("POST /api/admin/invitations/:id/portal/regenerate-pin", () => {
  it("gives a new PIN, ends old sessions and lockouts, and keeps updated_at", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const customer = await customerAgent();
    await serviceError(portalService.login(TOKEN_A, { pin: "111111" }, "203.0.113.7"));
    const before = (await prisma.invitation.findUniqueOrThrow({ where: { id } })).updatedAt;

    const res = await admin
      .post(`/api/admin/invitations/${id}/portal/regenerate-pin`)
      .set("Origin", FRONTEND_ORIGIN)
      .expect(200);
    const pin: string = res.body.data.pin;
    expect(pin).toMatch(/^\d{6}$/);

    await customer.get(base(TOKEN_A)).expect(401);
    const access = await admin.get(`/api/admin/invitations/${id}/portal`).expect(200);
    expect(access.body.data).toMatchObject({ pin, portalUrl: `http://localhost:3000/kelola/${TOKEN_A}` });
    expect(await prisma.portalLockout.count({ where: { invitationId: id } })).toBe(0);
    const after = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(after).toMatchObject({ portalPinVersion: 2, portalToken: TOKEN_A });
    expect(after.updatedAt.getTime()).toBe(before.getTime());

    if (pin !== PIN) await login(request.agent(createApp()), PIN).expect(401);
    await login(request.agent(createApp()), pin).expect(204);
  });

  it("works in any status but needs the first activation, and is admin only", async () => {
    const admin = await adminAgent();
    const ended = await portalInvitation(admin, TOKEN_A, "budi-ani", { status: "INACTIVE" });
    await admin.post(`/api/admin/invitations/${ended}/portal/regenerate-pin`).set("Origin", FRONTEND_ORIGIN).expect(200);

    const draft = await portalInvitation(admin, TOKEN_B, "rina-dodi", {
      status: "DRAFT",
      activatedAt: null,
      portalToken: null,
      portalPinEncrypted: null,
    });
    await admin.post(`/api/admin/invitations/${draft}/portal/regenerate-pin`).set("Origin", FRONTEND_ORIGIN).expect(409);

    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await admin.post(`/api/admin/invitations/${demo.id}/portal/regenerate-pin`).set("Origin", FRONTEND_ORIGIN).expect(404);
    await admin.post(`/api/admin/invitations/nope/portal/regenerate-pin`).set("Origin", FRONTEND_ORIGIN).expect(404);

    await request(createApp())
      .post(`/api/admin/invitations/${ended}/portal/regenerate-pin`)
      .set("Origin", FRONTEND_ORIGIN)
      .expect(401);
  });
});
