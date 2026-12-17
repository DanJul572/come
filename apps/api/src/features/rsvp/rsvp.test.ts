import {
  RSVP_CLOSED_MESSAGE,
  RSVP_DELETE_FORBIDDEN_MESSAGE,
  RSVP_RATE_LIMITED_MESSAGE,
  pernikahan,
  templates,
  type GuestListPage,
  type InvitationDetail,
  type PublicInvitationView,
  type RsvpListPage,
  type RsvpSummary,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { ensureDemoInvitations } from "../invitation";
import { syncTemplates } from "../template";
import { rsvpService } from "./rsvp.service";

type Agent = ReturnType<typeof request.agent>;
type App = ReturnType<typeof createApp>;

const DAY_MS = 24 * 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;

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

/** An ACTIVE invitation with the RSVP section on (max 2 people); `data` changes that. */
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
      rsvpMaxPax: 2,
      ...data,
    },
  });
  return created.id;
}

async function guest(invitationId: string, name: string, phone: string, code: string) {
  return prisma.guest.create({ data: { invitationId, name, phone, code, source: "ADMIN" } });
}

/** A guest's browser: no login. Pass the same app to share its rate-limit counter. */
function submit(app: App, slug: string, body: Record<string, unknown>) {
  return request(app).post(`/api/public/invitations/${slug}/rsvp`).set("Origin", FRONTEND_ORIGIN).send(body);
}

const base = (id: string) => `/api/admin/invitations/${id}/rsvps`;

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
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("POST /api/public/invitations/:slug/rsvp", () => {
  it("a personal link answering twice keeps ONE row with the latest answer and the guest's name", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");

    const first = await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "Orang Lain", attendance: "HADIR", pax: 2 });
    expect(first.status).toBe(201);
    expect(first.body.data).toEqual({ attendance: "HADIR", pax: 2 });
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "Pak Ahmad", attendance: "TIDAK_HADIR", pax: 2 }).expect(201);

    const rows = await prisma.rsvp.findMany({ where: { invitationId: id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ guestId: ahmad.id, name: "Pak Ahmad", attendance: "TIDAK_HADIR", pax: 0 });
  });

  it("parallel submissions of one personal link still give one row (upsert)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");

    const answers = await Promise.all(
      [1, 2, 1, 2, 1].map((pax) => submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "RAGU", pax })),
    );
    expect(answers.map((res) => res.status)).toEqual([201, 201, 201, 201, 201]);
    expect(await prisma.rsvp.count({ where: { invitationId: id } })).toBe(1);
  });

  it("a free link answering twice makes two unregistered entries", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);

    await submit(app, "budi-ani", { name: "Tamu Bebas", attendance: "HADIR", pax: 1 }).expect(201);
    await submit(app, "budi-ani", { name: "Tamu Bebas", attendance: "HADIR", pax: 2 }).expect(201);
    const rows = await prisma.rsvp.findMany({ where: { invitationId: id } });
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.guestId === null)).toBe(true);
  });

  it("an unknown guest code (or one of another invitation) is saved as an unregistered entry", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    const other = await invitation(agent, "andi-sari");
    await guest(other, "Tamu Lain", "6281234567890", "k7x2p9");

    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "Pak Ahmad", attendance: "HADIR", pax: 1 }).expect(201);
    await submit(app, "budi-ani", { guestCode: "bukan kode!", name: "Bu Siti", attendance: "HADIR", pax: 1 }).expect(201);
    const rows = await prisma.rsvp.findMany({ where: { invitationId: id }, orderBy: { name: "asc" } });
    expect(rows.map((row) => [row.name, row.guestId])).toEqual([
      ["Bu Siti", null],
      ["Pak Ahmad", null],
    ]);
  });

  it("rejects a pax above rsvp_max_pax and stores TIDAK_HADIR with pax 0", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);

    const tooMany = await submit(app, "budi-ani", { name: "A", attendance: "HADIR", pax: 3 });
    expect(tooMany.status).toBe(422);
    expect(tooMany.body.error.details).toEqual([{ path: "pax", message: "Jumlah orang 1–2" }]);
    await submit(app, "budi-ani", { name: "A", attendance: "TIDAK_HADIR", pax: 5 }).expect(201);
    expect(await prisma.rsvp.findFirst({ where: { invitationId: id } })).toMatchObject({ pax: 0 });
  });

  it("is closed after the deadline, with the RSVP section off, and when inactive or ended (403)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    await invitation(agent, "lewat-batas", { rsvpDeadline: new Date(Date.now() - 1000) });
    const offId = await invitation(agent, "tanpa-rsvp");
    const off = await prisma.invitation.findUniqueOrThrow({ where: { id: offId } });
    const content = structuredClone(off.content) as Record<string, { enabled: boolean }>;
    content["rsvp"]!.enabled = false;
    await prisma.invitation.update({ where: { id: offId }, data: { content: content as Prisma.InputJsonValue } });
    await invitation(agent, "nonaktif", { status: "INACTIVE" });
    await invitation(agent, "berakhir", { endsAt: new Date(Date.now() - DAY_MS) });

    for (const slug of ["lewat-batas", "tanpa-rsvp", "nonaktif", "berakhir"]) {
      const res = await submit(app, slug, { name: "A", attendance: "HADIR", pax: 1 });
      expect(res.status, slug).toBe(403);
      expect(res.body.error.message).toBe(RSVP_CLOSED_MESSAGE);
    }
    expect(await prisma.rsvp.count()).toBe(0);
  });

  it("is 404 for a draft, an unknown slug and a malformed slug", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    await invitation(agent, "masih-draf", { status: "DRAFT", activatedAt: null });

    for (const slug of ["masih-draf", "tidak-ada", "Bukan_Slug"]) {
      expect((await submit(app, slug, { name: "A", attendance: "HADIR", pax: 1 })).status, slug).toBe(404);
    }
  });

  it("a filled honeypot gets a normal answer, but nothing is saved", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    await invitation(agent);

    const res = await submit(app, "budi-ani", { name: "Bot", attendance: "HADIR", pax: 1, website: "http://spam" });
    expect(res.status).toBe(201);
    expect(await prisma.rsvp.count()).toBe(0);
  });

  it("limits 10 submissions per minute per IP and invitation (429); another invitation has its own quota", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    await invitation(agent);
    await invitation(agent, "andi-sari");

    for (let i = 0; i < 10; i += 1) {
      await submit(app, "budi-ani", { name: `Tamu ${i}`, attendance: "HADIR", pax: 1 }).expect(201);
    }
    const limited = await submit(app, "budi-ani", { name: "Tamu 11", attendance: "HADIR", pax: 1 });
    expect(limited.status).toBe(429);
    expect(limited.body.error.message).toBe(RSVP_RATE_LIMITED_MESSAGE);
    await submit(app, "andi-sari", { name: "Tamu", attendance: "HADIR", pax: 1 }).expect(201);
  });
});

describe("previous answer on the invitation page (rule 8)", () => {
  it("?g= returns the guest's last answer; a guest without one gets null", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await guest(id, "Bu Siti", "6281234567891", "m3n4p5");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "RAGU", pax: 2 }).expect(201);

    const answered = await request(app).get("/api/public/invitations/budi-ani?g=k7x2p9").expect(200);
    expect((answered.body.data as PublicInvitationView).guest).toEqual({
      name: "Pak Ahmad",
      code: "k7x2p9",
      rsvp: { attendance: "RAGU", pax: 2 },
      wish: null,
    });
    const fresh = await request(app).get("/api/public/invitations/budi-ani?g=m3n4p5").expect(200);
    expect((fresh.body.data as PublicInvitationView).guest).toEqual({ name: "Bu Siti", code: "m3n4p5", rsvp: null, wish: null });
  });
});

describe("admin RSVP endpoints", () => {
  async function seeded() {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await guest(id, "Bu Siti", "6281234567891", "m3n4p5");
    await guest(id, "Mas Joko", "6281234567892", "q8r9s2");
    const t0 = Date.now();
    const at = (minutes: number) => new Date(t0 + minutes * 60_000);
    await rsvpService.submit("budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "HADIR", pax: 2 }, at(1));
    await rsvpService.submit("budi-ani", { guestCode: "m3n4p5", name: "x", attendance: "RAGU", pax: 1 }, at(2));
    await rsvpService.submit("budi-ani", { name: "Tamu Bebas", attendance: "HADIR", pax: 1 }, at(3));
    await rsvpService.submit("budi-ani", { name: "=HYPERLINK(1)", attendance: "TIDAK_HADIR", pax: 0 }, at(4));
    return { agent, id };
  }

  it("lists newest answer first, with phone for registered guests", async () => {
    const { agent, id } = await seeded();
    const res = await agent.get(base(id)).expect(200);
    const page: RsvpListPage = res.body.data;
    expect(page.total).toBe(4);
    expect(page.items.map((item) => item.name)).toEqual(["=HYPERLINK(1)", "Tamu Bebas", "Bu Siti", "Pak Ahmad"]);
    expect(page.items[3]).toMatchObject({
      registered: true,
      phone: "6281234567890",
      phoneDisplay: "0812-3456-7890",
      attendance: "HADIR",
      pax: 2,
    });
    expect(page.items[1]).toMatchObject({ registered: false, phone: null, phoneDisplay: null });
  });

  it("filters by attendance, registered, and searches name or phone", async () => {
    const { agent, id } = await seeded();
    const names = async (query: string) =>
      ((await agent.get(`${base(id)}?${query}`).expect(200)).body.data as RsvpListPage).items.map((item) => item.name);

    expect(await names("attendance=HADIR")).toEqual(["Tamu Bebas", "Pak Ahmad"]);
    expect(await names("registered=no")).toEqual(["=HYPERLINK(1)", "Tamu Bebas"]);
    expect(await names("registered=yes&attendance=RAGU")).toEqual(["Bu Siti"]);
    expect(await names("q=siti")).toEqual(["Bu Siti"]);
    expect(await names("q=0812-3456-7890")).toEqual(["Pak Ahmad"]);
    expect(await names("pageSize=1&page=2")).toEqual(["Tamu Bebas"]);
    expect((await agent.get(`${base(id)}?attendance=MUNGKIN`)).status).toBe(422);
  });

  it("summarizes responses, people and guests that have not answered", async () => {
    const { agent, id } = await seeded();
    const summary: RsvpSummary = (await agent.get(`${base(id)}/summary`).expect(200)).body.data;
    expect(summary).toEqual({
      total: 4,
      hadir: { responses: 2, pax: 3 },
      ragu: { responses: 1, pax: 1 },
      tidakHadir: { responses: 1 },
      guests: { total: 3, notResponded: 1 },
    });
  });

  it("exports every RSVP as CSV with BOM, display phone, labels, WIB time and formula protection", async () => {
    const { agent, id } = await seeded();
    const res = await agent.get(`${base(id)}/export.csv?attendance=HADIR`).buffer(true).parse((r, cb) => {
      const chunks: Buffer[] = [];
      r.on("data", (chunk: Buffer) => chunks.push(chunk));
      r.on("end", () => cb(null, Buffer.concat(chunks).toString("utf8")));
    });
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toMatch(/^attachment; filename="?rsvp-budi-ani-\d{8}\.csv"?$/);
    const text = res.body as string;
    expect(text.startsWith("﻿")).toBe(true);
    const lines = text.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("nama,terdaftar,nomor_hp,kehadiran,jumlah_orang,waktu_respons");
    // Ignores the filter of the screen (rule 21): all 4 rows.
    expect(lines).toHaveLength(5);
    expect(lines[1]).toMatch(/^'=HYPERLINK\(1\),tidak,,Tidak Hadir,0,\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(lines[3]).toMatch(/^Bu Siti,ya,0812-3456-7891,Masih Ragu,1,/);
  });

  it("deletes one RSVP (admin), 404 for an unknown or malformed id", async () => {
    const { agent, id } = await seeded();
    const rsvp = await prisma.rsvp.findFirstOrThrow({ where: { name: "Tamu Bebas" } });
    await agent.delete(`${base(id)}/${rsvp.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    expect(await prisma.rsvp.count()).toBe(3);
    await agent.delete(`${base(id)}/${rsvp.id}`).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.delete(`${base(id)}/bukan-uuid`).set("Origin", FRONTEND_ORIGIN).expect(404);
  });

  it("is 404 for the demo invitation and requires login", async () => {
    const agent = await loggedInAgent();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await agent.get(base(demo.id)).expect(404);
    await agent.get(`${base(demo.id)}/summary`).expect(404);
    await request(createApp()).get(base(demo.id)).expect(401);
  });
});

describe("customer actor (portal routes come with fitur 11)", () => {
  it("can see RSVPs while AKTIF or BERAKHIR, never delete; DRAF/NONAKTIF are closed", async () => {
    const agent = await loggedInAgent();
    const customer = { kind: "customer" } as const;
    const query = { attendance: "all", registered: "all", page: 1, pageSize: 50, q: undefined } as const;
    const active = await invitation(agent);
    const ended = await invitation(agent, "berakhir", { endsAt: new Date(Date.now() - DAY_MS) });
    const draft = await invitation(agent, "draf", { status: "DRAFT", activatedAt: null });
    const inactive = await invitation(agent, "nonaktif", { status: "INACTIVE" });
    const row = await prisma.rsvp.create({ data: { invitationId: active, name: "A", attendance: "HADIR", pax: 1 } });

    await expect(rsvpService.list(active, query, customer)).resolves.toMatchObject({ total: 1 });
    await expect(rsvpService.summary(ended, customer)).resolves.toMatchObject({ total: 0 });
    await expect(rsvpService.exportCsv(ended, customer)).resolves.toMatchObject({ filename: expect.any(String) });
    expect(await serviceError(rsvpService.remove(active, row.id, customer))).toMatchObject({
      status: 403,
      message: RSVP_DELETE_FORBIDDEN_MESSAGE,
    });
    expect(await serviceError(rsvpService.list(draft, query, customer))).toMatchObject({ status: 403 });
    expect(await serviceError(rsvpService.summary(inactive, customer))).toMatchObject({ status: 403 });
  });
});

describe("guests and RSVPs together", () => {
  it("deleting a guest keeps the RSVP as unregistered with its name (rule 9)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "HADIR", pax: 2 }).expect(201);

    await agent.delete(`/api/admin/invitations/${id}/guests/${ahmad.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    expect(await prisma.rsvp.findFirstOrThrow({ where: { invitationId: id } })).toMatchObject({
      guestId: null,
      name: "Pak Ahmad",
      attendance: "HADIR",
      pax: 2,
    });
  });

  it("renaming a guest renames the RSVP but keeps its response time (rules 10–11)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    const ahmad = await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "HADIR", pax: 1 }).expect(201);
    const before = await prisma.rsvp.findFirstOrThrow({ where: { guestId: ahmad.id } });

    const res = await agent
      .put(`/api/admin/invitations/${id}/guests/${ahmad.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Bapak Ahmad Fauzi", phone: "6281234567890" })
      .expect(200);
    expect(res.body.data.rsvp).toMatchObject({ attendance: "HADIR", pax: 1 });
    const after = await prisma.rsvp.findFirstOrThrow({ where: { guestId: ahmad.id } });
    expect(after.name).toBe("Bapak Ahmad Fauzi");
    expect(after.respondedAt).toEqual(before.respondedAt);
  });

  it("the guest list shows each guest's RSVP and filters on it (rule 18)", async () => {
    const app = createApp();
    const agent = await loggedInAgent(app);
    const id = await invitation(agent);
    await guest(id, "Pak Ahmad", "6281234567890", "k7x2p9");
    await guest(id, "Bu Siti", "6281234567891", "m3n4p5");
    await submit(app, "budi-ani", { guestCode: "k7x2p9", name: "x", attendance: "RAGU", pax: 2 }).expect(201);

    const list = async (query = "") =>
      (await agent.get(`/api/admin/invitations/${id}/guests${query}`).expect(200)).body.data as GuestListPage;
    const all = await list();
    expect(all.items.find((item) => item.name === "Pak Ahmad")?.rsvp).toMatchObject({
      attendance: "RAGU",
      pax: 2,
      respondedAt: expect.any(String),
    });
    expect(all.items.find((item) => item.name === "Bu Siti")?.rsvp).toBeNull();
    expect((await list("?rsvp=responded")).items.map((item) => item.name)).toEqual(["Pak Ahmad"]);
    expect((await list("?rsvp=none")).items.map((item) => item.name)).toEqual(["Bu Siti"]);
    expect((await agent.get(`/api/admin/invitations/${id}/guests?rsvp=mungkin`)).status).toBe(422);
  });
});
