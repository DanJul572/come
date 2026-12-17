import { readFileSync } from "node:fs";
import {
  WISH_CLOSED_MESSAGE,
  WISH_RATE_LIMITED_MESSAGE,
  WISH_READ_ONLY_MESSAGE,
  pernikahan,
  templates,
  validateContent,
  type InvitationDetail,
  type PublicInvitationView,
  type PublicWishPage,
  type WishItem,
  type WishListPage,
  type WishSubmitResult,
  type WishSummary,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { encryptPin } from "../../shared/lib/crypto";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { ensureDemoInvitations } from "../invitation";
import { syncTemplates } from "../template";
import { decodeWishCursor, encodeWishCursor } from "./wish.cursor";

type Agent = ReturnType<typeof request.agent>;
type App = ReturnType<typeof createApp>;

const DAY_MS = 24 * 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;
const PIN = "042719";
const PORTAL_TOKEN = "WWWWWWWWWWWWWWWWWWWWWWWW";

async function loggedInAgent(app: App = createApp()): Promise<Agent> {
  await createTestAdmin();
  const agent = request.agent(app);
  await agent
    .post("/api/auth/login")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    .expect(200);
  return agent;
}

/** An ACTIVE invitation with the wishes section on and a portal; `data` changes that. */
async function invitation(agent: Agent, slug = "budi-ani", data: Prisma.InvitationUpdateInput = {}): Promise<string> {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  await prisma.invitation.update({
    where: { id: created.id },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
      title: pernikahan.getTitle(content),
      status: "ACTIVE",
      activatedAt: new Date(),
      endsAt: new Date(Date.now() + 30 * DAY_MS),
      ...data,
    },
  });
  return created.id;
}

async function setWishSection(id: string, enabled: boolean) {
  const row = await prisma.invitation.findUniqueOrThrow({ where: { id }, select: { content: true } });
  const content = row.content as unknown as typeof pernikahan.demoContent;
  content.ucapan.enabled = enabled;
  await prisma.invitation.update({ where: { id }, data: { content: content as unknown as Prisma.InputJsonValue } });
}

async function guest(invitationId: string, name: string, phone: string, code: string) {
  return prisma.guest.create({ data: { invitationId, name, phone, code, source: "ADMIN" } });
}

/** A guest's browser: no login. Pass the same app to share its rate-limit counter. */
function submit(app: App, slug: string, body: Record<string, unknown>) {
  return request(app).post(`/api/public/invitations/${slug}/wishes`).set("Origin", FRONTEND_ORIGIN).send(body);
}

/** `count` wishes one minute apart, the newest first in the list ("Tamu 1"). */
async function manyWishes(invitationId: string, count: number, start = Date.now()) {
  await prisma.wish.createMany({
    data: Array.from({ length: count }, (_, i) => ({
      invitationId,
      name: `Tamu ${i + 1}`,
      message: `Ucapan ${i + 1}`,
      sentAt: new Date(start - i * 60_000),
    })),
  });
}

const adminBase = (id: string) => `/api/admin/invitations/${id}/wishes`;
const portalBase = `/api/portal/${PORTAL_TOKEN}/wishes`;

async function customerAgent(): Promise<Agent> {
  const agent = request.agent(createApp());
  await agent.post(`/api/portal/${PORTAL_TOKEN}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin: PIN }).expect(204);
  return agent;
}

const withPortal = { portalToken: PORTAL_TOKEN, portalPinEncrypted: encryptPin(PIN) } satisfies Prisma.InvitationUpdateInput;

beforeEach(async () => {
  await resetDatabase();
  await syncTemplates();
  await syncCategories();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("POST /api/public/invitations/:slug/wishes", () => {
  it("a personal link sending twice keeps ONE wish with the latest text, the guest's name and a newer sent_at", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");

    const first = await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "Orang Lain", message: "Selamat!" });
    expect(first.status).toBe(201);
    const firstBody: WishSubmitResult = first.body.data;
    expect(firstBody).toMatchObject({ wish: { name: "Pak Ahmad", message: "Selamat!" }, listed: true });
    const second = await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", message: "Selamat ya, Budi!" });
    expect(second.status).toBe(201);

    const rows = await prisma.wish.findMany({ where: { invitationId: id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ guestId: ahmad.id, name: "Pak Ahmad", message: "Selamat ya, Budi!", isHidden: false });
    expect(second.body.data.wish.id).toBe(firstBody.wish.id);
    expect(new Date(second.body.data.wish.sentAt).getTime()).toBeGreaterThanOrEqual(
      new Date(firstBody.wish.sentAt).getTime(),
    );
  });

  it("parallel submissions of one personal link still give one row (upsert)", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");

    const answers = await Promise.all(
      ["a", "b", "c", "d", "e"].map((message) => submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", message })),
    );
    expect(answers.map((res) => res.status)).toEqual([201, 201, 201, 201, 201]);
    expect(await prisma.wish.count({ where: { invitationId: id } })).toBe(1);
  });

  it("a free link sending twice makes two unregistered entries; an unknown code too", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));

    await submit(app, "budi-ani", { name: "Tamu Bebas", message: "Satu" }).expect(201);
    await submit(app, "budi-ani", { name: "Tamu Bebas", message: "Dua" }).expect(201);
    await submit(app, "budi-ani", { guestCode: "zzzzzz", name: "Kode Asing", message: "Tiga" }).expect(201);
    const rows = await prisma.wish.findMany({ where: { invitationId: id } });
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.guestId === null)).toBe(true);
    expect(rows.find((row) => row.message === "Tiga")?.name).toBe("Kode Asing");
  });

  it("keeps a hidden wish hidden when its guest updates it, and says it is not listed (rules 5, 7)", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", message: "Tidak pantas" }).expect(201);
    await prisma.wish.updateMany({ where: { invitationId: id }, data: { isHidden: true } });

    const res = await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", message: "Versi baru" }).expect(201);
    expect(res.body.data).toMatchObject({ wish: { message: "Versi baru" }, listed: false });
    expect(Object.keys(res.body.data.wish).sort()).toEqual(["id", "message", "name", "sentAt"]);
    expect(await prisma.wish.findFirst({ where: { invitationId: id } })).toMatchObject({ isHidden: true });

    const page = await request(app).get("/api/public/invitations/budi-ani?g=k7x2p9").expect(200);
    const view = page.body.data as PublicInvitationView;
    expect(view.wishes).toMatchObject({ items: [], total: 0 });
    // The guest's own form is still filled with it.
    expect(view.guest?.wish).toEqual({ message: "Versi baru" });
  });

  it("tidies the text, keeps HTML as text and refuses 501 characters (rule 4)", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));

    await submit(app, "budi-ani", { name: "Rina", message: "  <b>Hai</b>\r\n\r\n\r\n\r\nSelamat  " }).expect(201);
    expect((await prisma.wish.findFirstOrThrow({ where: { invitationId: id } })).message).toBe("<b>Hai</b>\n\nSelamat");

    const tooLong = await submit(app, "budi-ani", { name: "Rina", message: "a".repeat(501) }).expect(422);
    expect(tooLong.body.error.details).toEqual([{ path: "message", message: "Ucapan maksimal 500 karakter" }]);
    await submit(app, "budi-ani", { name: "Rina", message: "a".repeat(500) }).expect(201);
  });

  it("refuses the 6th wish in a minute from one IP to one invitation, not to another (rule 9)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    await invitation(agent);
    await invitation(agent, "lain-lagi");

    for (let i = 0; i < 5; i++) await submit(app, "budi-ani", { name: "Rina", message: `Ke-${i}` }).expect(201);
    const blocked = await submit(app, "budi-ani", { name: "Rina", message: "Ke-6" }).expect(429);
    expect(blocked.body.error.message).toBe(WISH_RATE_LIMITED_MESSAGE);
    await submit(app, "lain-lagi", { name: "Rina", message: "Boleh" }).expect(201);
  });

  it("answers a filled honeypot with success but saves nothing (rule 10)", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    const res = await submit(app, "budi-ani", { name: "Bot", message: "Beli sekarang", website: "http://spam" }).expect(201);
    expect(res.body.data).toMatchObject({ wish: { name: "Bot", message: "Beli sekarang" }, listed: true });
    expect(await prisma.wish.count({ where: { invitationId: id } })).toBe(0);
  });

  it("is 403 when inactive, ended or the section is off, and 404 for a draft or an unknown slug (rule 7)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const inactive = await invitation(agent, "nonaktif", { status: "INACTIVE" });
    await invitation(agent, "berakhir", { endsAt: new Date(Date.now() - DAY_MS) });
    const off = await invitation(agent, "tanpa-ucapan");
    await setWishSection(off, false);
    await invitation(agent, "draf", { status: "DRAFT", activatedAt: null, endsAt: null });

    for (const slug of ["nonaktif", "berakhir", "tanpa-ucapan"]) {
      const res = await submit(app, slug, { name: "Rina", message: "Halo" }).expect(403);
      expect(res.body.error.message).toBe(WISH_CLOSED_MESSAGE);
    }
    await submit(app, "draf", { name: "Rina", message: "Halo" }).expect(404);
    await submit(app, "tidak-ada", { name: "Rina", message: "Halo" }).expect(404);
    await submit(app, "Bukan Slug!", { name: "Rina", message: "Halo" }).expect(404);
    expect(await prisma.wish.count({ where: { invitationId: inactive } })).toBe(0);
  });
});

describe("the wishes on the invitation page (rules 11–18)", () => {
  it("sends the 20 newest visible wishes with the count, and the guest's own wish", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await manyWishes(id, 30);
    await prisma.wish.updateMany({ where: { invitationId: id, name: "Tamu 2" }, data: { isHidden: true } });
    await prisma.wish.create({
      data: { invitationId: id, guestId: ahmad.id, name: "Pak Ahmad", message: "Dari Ahmad", sentAt: new Date(Date.now() - DAY_MS) },
    });

    const res = await request(app).get("/api/public/invitations/budi-ani?g=k7x2p9").expect(200);
    const view = res.body.data as PublicInvitationView;
    expect(view.wishes?.total).toBe(30);
    expect(view.wishes?.open).toBe(true);
    expect(view.wishes?.items).toHaveLength(20);
    expect(view.wishes?.items.map((item) => item.name).slice(0, 3)).toEqual(["Tamu 1", "Tamu 3", "Tamu 4"]);
    expect(view.wishes?.nextCursor).not.toBeNull();
    // Rule 22: an allow-list of fields.
    expect(Object.keys(view.wishes!.items[0]!).sort()).toEqual(["id", "message", "name", "sentAt"]);
    expect(view.guest?.wish).toEqual({ message: "Dari Ahmad" });
  });

  it("is null when the section is off; the guest without a wish has wish null", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");

    const on = await request(app).get("/api/public/invitations/budi-ani?g=k7x2p9").expect(200);
    expect(on.body.data.wishes).toEqual({ items: [], nextCursor: null, total: 0, open: true });
    expect(on.body.data.guest.wish).toBeNull();

    await setWishSection(id, false);
    const off = await request(app).get("/api/public/invitations/budi-ani").expect(200);
    expect(off.body.data.wishes).toBeNull();
  });

  it("loads the next pages by cursor until none is left, without duplicates when new wishes arrive", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app));
    await manyWishes(id, 45, Date.now() - 60_000);

    const first = (await request(app).get("/api/public/invitations/budi-ani").expect(200)).body.data as PublicInvitationView;
    const seen = first.wishes!.items.map((item) => item.id);
    // A new wish from another guest while this one scrolls (rule 16).
    await submit(app, "budi-ani", { name: "Tamu Baru", message: "Baru saja" }).expect(201);

    let cursor = first.wishes!.nextCursor;
    const sizes: number[] = [];
    while (cursor) {
      const res = await request(app).get(`/api/public/invitations/budi-ani/wishes?cursor=${cursor}`).expect(200);
      expect(res.headers["cache-control"]).toBe("no-store");
      const page = res.body.data as PublicWishPage;
      sizes.push(page.items.length);
      seen.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor;
    }
    expect(sizes).toEqual([20, 5]);
    expect(seen).toHaveLength(45);
    expect(new Set(seen).size).toBe(45);
  });

  it("refuses a cursor it did not make (422)", async () => {
    const app = createApp();
    await invitation(await loggedInAgent(app));
    for (const cursor of ["abc", Buffer.from("bukan|waktu").toString("base64url")]) {
      const res = await request(app).get(`/api/public/invitations/budi-ani/wishes?cursor=${cursor}`).expect(422);
      expect(res.body.error.details[0].path).toBe("cursor");
    }
  });

  it("gives an empty list when inactive or the section is off, and 404 for a draft", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const inactive = await invitation(agent, "nonaktif", { status: "INACTIVE" });
    await manyWishes(inactive, 3);
    await invitation(agent, "draf", { status: "DRAFT", activatedAt: null, endsAt: null });

    const res = await request(app).get("/api/public/invitations/nonaktif/wishes").expect(200);
    expect(res.body.data).toEqual({ items: [], nextCursor: null });
    await request(app).get("/api/public/invitations/draf/wishes").expect(404);
  });

  it("shows the real wishes in the preview of a draft, with their own next-page endpoint", async () => {
    const app = createApp();
    const id = await invitation(await loggedInAgent(app), "draf", { status: "DRAFT", activatedAt: null, endsAt: null });
    await manyWishes(id, 25);
    const { previewToken } = await prisma.invitation.findUniqueOrThrow({ where: { id }, select: { previewToken: true } });

    const view = (await request(app).get(`/api/public/preview/${previewToken}`).expect(200)).body.data as PublicInvitationView;
    expect(view.wishes).toMatchObject({ total: 25, open: true });
    const next = await request(app).get(`/api/public/preview/${previewToken}/wishes?cursor=${view.wishes!.nextCursor}`);
    expect(next.status).toBe(200);
    expect(next.body.data.items).toHaveLength(5);
    await request(app).get("/api/public/preview/AAAAAAAAAAAAAAAAAAAAAAAA/wishes").expect(404);
  });

  it("gives the demo 6 sample wishes, newest first, without a next page (rule 18)", async () => {
    const res = await request(createApp()).get(`/api/public/demo/${TEMPLATE}`).expect(200);
    const wishes = (res.body.data as PublicInvitationView).wishes!;
    expect(wishes).toMatchObject({ total: 6, nextCursor: null, open: true });
    expect(wishes.items).toHaveLength(6);
    const times = wishes.items.map((item) => item.sentAt);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("makes a cursor that finds its own row again (milliseconds are kept)", () => {
    const cursor = { sentAt: new Date("2027-06-01T03:00:00.123Z"), id: "0193a5b0-7c1e-7000-8000-000000000001" };
    expect(decodeWishCursor(encodeWishCursor(cursor))).toEqual(cursor);
  });
});

describe("admin wish endpoints", () => {
  it("lists with filter and search, summarizes, hides, shows and deletes (rules 23, 26–29)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await manyWishes(id, 3);
    await prisma.wish.create({
      data: { invitationId: id, guestId: ahmad.id, name: "Pak Ahmad", message: "Barakallah untuk kalian", sentAt: new Date(Date.now() - DAY_MS) },
    });

    const all = (await agent.get(adminBase(id)).expect(200)).body.data as WishListPage;
    expect(all.total).toBe(4);
    expect(all.items.map((item) => item.name)).toEqual(["Tamu 1", "Tamu 2", "Tamu 3", "Pak Ahmad"]);
    expect(all.items[3]).toMatchObject({ registered: true, isHidden: false });

    const target = all.items[1]!;
    const hidden = await agent.patch(`${adminBase(id)}/${target.id}`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: true });
    expect(hidden.status).toBe(200);
    expect(hidden.body.data as WishItem).toMatchObject({ id: target.id, isHidden: true, sentAt: target.sentAt });

    const onlyHidden = (await agent.get(`${adminBase(id)}?visibility=hidden`).expect(200)).body.data as WishListPage;
    expect(onlyHidden.items.map((item) => item.id)).toEqual([target.id]);
    const search = (await agent.get(`${adminBase(id)}?q=BARAKALLAH`).expect(200)).body.data as WishListPage;
    expect(search.items.map((item) => item.name)).toEqual(["Pak Ahmad"]);
    const summary = (await agent.get(`${adminBase(id)}/summary`).expect(200)).body.data as WishSummary;
    expect(summary).toEqual({ total: 4, visible: 3, hidden: 1 });

    // Hidden wishes neither show nor count on the invitation.
    const view = (await request(createApp()).get("/api/public/invitations/budi-ani").expect(200)).body.data as PublicInvitationView;
    expect(view.wishes?.total).toBe(3);
    expect(view.wishes?.items.map((item) => item.id)).not.toContain(target.id);

    await agent.patch(`${adminBase(id)}/${target.id}`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: false }).expect(200);
    await agent.delete(`${adminBase(id)}/${target.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    await agent.delete(`${adminBase(id)}/${target.id}`).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.patch(`${adminBase(id)}/bukan-uuid`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: true }).expect(404);
    await agent.patch(`${adminBase(id)}/${all.items[0]!.id}`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: "ya" }).expect(422);
    expect(await prisma.wish.count({ where: { invitationId: id } })).toBe(3);
  });

  it("exports every wish as CSV, line breaks kept inside the cell (rules 30–31)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await prisma.wish.create({
      data: { invitationId: id, name: "Rina", message: "Baris satu\nBaris dua", sentAt: new Date("2027-06-01T03:05:00.000Z") },
    });
    await prisma.wish.create({
      data: { invitationId: id, name: "Dimas", message: "=1+1", isHidden: true, sentAt: new Date("2027-06-01T02:00:00.000Z") },
    });

    const res = await agent.get(`${adminBase(id)}/export.csv?visibility=visible`).expect(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toMatch(/^attachment; filename="?ucapan-budi-ani-\d{8}\.csv"?$/);
    expect(res.text).toBe(
      '﻿nama,terdaftar,ucapan,status,waktu\r\nRina,tidak,"Baris satu\nBaris dua",Tampil,2027-06-01 10:05\r\nDimas,tidak,\'=1+1,Tersembunyi,2027-06-01 09:00\r\n',
    );
  });

  it("has no wishes for the demo invitation (rule 25) and needs a login", async () => {
    const agent = await loggedInAgent();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await agent.get(adminBase(demo.id)).expect(404);
    await agent.get(`${adminBase(demo.id)}/export.csv`).expect(404);
    await request(createApp()).get(adminBase(demo.id)).expect(401);
  });
});

describe("portal wish endpoints (rules 23–24)", () => {
  it("lets the customer hide and delete while AKTIF", async () => {
    const id = await invitation(await loggedInAgent(), "budi-ani", withPortal);
    await manyWishes(id, 2);
    const customer = await customerAgent();

    const page = (await customer.get(portalBase).expect(200)).body.data as WishListPage;
    expect(page.items).toHaveLength(2);
    await customer.patch(`${portalBase}/${page.items[0]!.id}`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: true }).expect(200);
    await customer.delete(`${portalBase}/${page.items[1]!.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    expect((await customer.get(`${portalBase}/summary`).expect(200)).body.data).toEqual({ total: 1, visible: 0, hidden: 1 });
  });

  it("only shows and downloads once the invitation has ended", async () => {
    const id = await invitation(await loggedInAgent(), "budi-ani", withPortal);
    await manyWishes(id, 1);
    const customer = await customerAgent();
    await prisma.invitation.update({ where: { id }, data: { endsAt: new Date(Date.now() - DAY_MS) } });

    const page = (await customer.get(portalBase).expect(200)).body.data as WishListPage;
    await customer.get(`${portalBase}/export.csv`).expect(200);
    const wishId = page.items[0]!.id;
    const patch = await customer.patch(`${portalBase}/${wishId}`).set("Origin", FRONTEND_ORIGIN).send({ isHidden: true });
    expect(patch.status).toBe(403);
    expect(patch.body.error.message).toBe(WISH_READ_ONLY_MESSAGE);
    await customer.delete(`${portalBase}/${wishId}`).set("Origin", FRONTEND_ORIGIN).expect(403);
  });
});

describe("guests and wishes together (rules 19–20)", () => {
  it("renaming a guest renames the wish without moving it; deleting the guest keeps the wish", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", message: "Selamat" }).expect(201);
    const before = await prisma.wish.findFirstOrThrow({ where: { invitationId: id } });

    await agent
      .put(`/api/admin/invitations/${id}/guests/${ahmad.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Bapak Ahmad", phone: "081234567890" })
      .expect(200);
    const renamed = await prisma.wish.findFirstOrThrow({ where: { invitationId: id } });
    expect(renamed).toMatchObject({ name: "Bapak Ahmad", sentAt: before.sentAt });

    await agent.delete(`/api/admin/invitations/${id}/guests/${ahmad.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    expect(await prisma.wish.findFirstOrThrow({ where: { invitationId: id } })).toMatchObject({
      guestId: null,
      name: "Bapak Ahmad",
    });
  });
});

describe("migration 20261217120000_wishes (rule 3)", () => {
  it("adds the section off to shared invitations and on to drafts and the demo, once", async () => {
    const agent = await loggedInAgent();
    const active = await invitation(agent, "aktif");
    const inactive = await invitation(agent, "nonaktif", { status: "INACTIVE" });
    const ended = await invitation(agent, "berakhir", { endsAt: new Date(Date.now() - DAY_MS) });
    const draft = await invitation(agent, "draf", { status: "DRAFT", activatedAt: null, endsAt: null });
    const kept = await invitation(agent, "sudah-ada");
    await setWishSection(kept, false);
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true }, select: { id: true } });
    // As before the migration: no ucapan in the content.
    await prisma.$executeRawUnsafe(`UPDATE "invitations" SET "content" = "content" - 'ucapan' WHERE "slug" <> 'sudah-ada' OR "slug" IS NULL`);

    const sql = readFileSync(new URL("../../../prisma/migrations/20261217120000_wishes/migration.sql", import.meta.url), "utf8");
    const update = sql.slice(sql.indexOf('UPDATE "invitations"'));
    await prisma.$executeRawUnsafe(update);
    await prisma.$executeRawUnsafe(update);

    const sectionOf = async (id: string) => {
      const row = await prisma.invitation.findUniqueOrThrow({ where: { id }, select: { content: true } });
      return (row.content as Record<string, unknown>)["ucapan"];
    };
    const off = { enabled: false, data: { teksPengantar: "" } };
    const on = { enabled: true, data: { teksPengantar: "Kirimkan doa dan ucapan terbaik untuk kami." } };
    expect(await sectionOf(active)).toEqual(off);
    expect(await sectionOf(inactive)).toEqual(off);
    expect(await sectionOf(ended)).toEqual(off);
    expect(await sectionOf(draft)).toEqual(on);
    expect(await sectionOf(demo.id)).toEqual(on);
    // Already had it: left as it was (its own intro text stays).
    expect(await sectionOf(kept)).toEqual({ ...on, enabled: false });
    // The content is complete again, so it can be saved.
    const row = await prisma.invitation.findUniqueOrThrow({ where: { id: active }, select: { content: true } });
    expect(validateContent(pernikahan, row.content, "draft").success).toBe(true);
  });
});
