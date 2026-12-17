import {
  GUEST_LIMIT_MESSAGE,
  GUEST_PHONE_TAKEN_MESSAGE,
  GUEST_READ_ONLY_MESSAGE,
  pernikahan,
  templates,
  type GuestImportResult,
  type GuestItem,
  type GuestListPage,
  type InvitationDetail,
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
import { guestService } from "./guest.service";

type Agent = ReturnType<typeof request.agent>;

const DAY_MS = 24 * 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;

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

/** A draft invitation created through the admin API; `data` puts it in another state. */
async function invitation(agent: Agent, slug = "budi-ani", data: Prisma.InvitationUpdateInput = {}): Promise<string> {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  if (Object.keys(data).length > 0) await prisma.invitation.update({ where: { id: created.id }, data });
  return created.id;
}

function activeData(): Prisma.InvitationUpdateInput {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  return {
    content: content as unknown as Prisma.InputJsonValue,
    title: pernikahan.getTitle(content),
    status: "ACTIVE",
    activatedAt: new Date(),
    endsAt: new Date(Date.now() + 30 * DAY_MS),
  };
}

const base = (id: string) => `/api/admin/invitations/${id}/guests`;

function addGuest(agent: Agent, id: string, name: string, phone: string) {
  return agent.post(base(id)).set("Origin", FRONTEND_ORIGIN).send({ name, phone });
}

function importCsv(agent: Agent, id: string, content: string | Buffer, filename = "tamu.csv") {
  const bytes = typeof content === "string" ? Buffer.from(content, "utf8") : content;
  return agent.post(`${base(id)}/import`).set("Origin", FRONTEND_ORIGIN).attach("file", bytes, filename);
}

/** n guests straight into the database, numbers 6281200000000 + i. */
async function seedGuests(invitationId: string, n: number, sent = false) {
  await prisma.guest.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      invitationId,
      name: `Tamu ${i}`,
      phone: String(6281200000000 + i),
      code: `s${String(i).padStart(5, "0")}`,
      source: "ADMIN" as const,
      sentAt: sent ? new Date() : null,
    })),
  });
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
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("guest CRUD (admin)", () => {
  it("adds a guest with a normalized phone, a 6-character code and a personal link", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);

    for (const [i, phone] of ["0812-3456-7890", "+6281234567891", "81234567892"].entries()) {
      const res = await addGuest(agent, id, ` Tamu ${i} `, phone).expect(201);
      const guest: GuestItem = res.body.data;
      expect(guest).toMatchObject({ name: `Tamu ${i}`, phone: `628123456789${i}`, sentAt: null, source: "ADMIN" });
      expect(guest.phoneDisplay).toBe(`0812-3456-789${i}`);
      expect(guest.code).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{6}$/);
      expect(guest.link).toBe(`http://localhost:3000/budi-ani?g=${guest.code}`);
    }
  });

  it("refuses a phone already in the invitation, but allows it in another one (rule 3)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const other = await invitation(agent, "citra-dodi");
    await addGuest(agent, id, "Ahmad", "081234567890").expect(201);

    const res = await addGuest(agent, id, "Ahmad lagi", "+62 812 3456 7890").expect(409);
    expect(res.body.error).toMatchObject({ message: GUEST_PHONE_TAKEN_MESSAGE, details: [{ path: "phone" }] });
    await addGuest(agent, other, "Ahmad", "081234567890").expect(201);
  });

  it("validates the input", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const res = await addGuest(agent, id, "", "123").expect(422);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toEqual(["name", "phone"]);
  });

  it("lists newest first, searches by name and by typed number, filters by sent, counts everything (rules 20–22)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await addGuest(agent, id, "Ahmad Fauzi", "081234567890").expect(201);
    await addGuest(agent, id, "Siti Aminah", "081298765432").expect(201);
    await prisma.guest.updateMany({ where: { invitationId: id, name: "Ahmad Fauzi" }, data: { sentAt: new Date() } });

    const all: GuestListPage = (await agent.get(base(id)).expect(200)).body.data;
    expect(all.items.map((g) => g.name)).toEqual(["Siti Aminah", "Ahmad Fauzi"]);
    expect(all).toMatchObject({ total: 2, page: 1, pageSize: 10, counts: { total: 2, sent: 1 }, limit: 1000 });

    const byName: GuestListPage = (await agent.get(`${base(id)}?q=aMIn`).expect(200)).body.data;
    expect(byName.items.map((g) => g.name)).toEqual(["Siti Aminah"]);
    const byPhone: GuestListPage = (await agent.get(`${base(id)}?q=0812-98`).expect(200)).body.data;
    expect(byPhone.items.map((g) => g.name)).toEqual(["Siti Aminah"]);
    const oneChar: GuestListPage = (await agent.get(`${base(id)}?q=x`).expect(200)).body.data;
    expect(oneChar.total).toBe(2);

    const notSent: GuestListPage = (await agent.get(`${base(id)}?sent=no`).expect(200)).body.data;
    expect(notSent.items.map((g) => g.name)).toEqual(["Siti Aminah"]);
    expect(notSent).toMatchObject({ total: 1, counts: { total: 2, sent: 1 } });
  });

  it("pages the list", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await seedGuests(id, 120);
    const page3: GuestListPage = (await agent.get(`${base(id)}?page=3&pageSize=50`).expect(200)).body.data;
    expect(page3.items).toHaveLength(20);
    expect(page3.total).toBe(120);
    await agent.get(`${base(id)}?pageSize=101`).expect(422);
  });

  it("keeps the code on edit and resets the sent status only when the number changes (rules 4, 7)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const created: GuestItem = (await addGuest(agent, id, "Ahmad", "081234567890").expect(201)).body.data;
    await prisma.guest.update({ where: { id: created.id }, data: { sentAt: new Date() } });

    const renamed: GuestItem = (
      await agent.put(`${base(id)}/${created.id}`).set("Origin", FRONTEND_ORIGIN).send({ name: "Pak Ahmad", phone: "6281234567890" }).expect(200)
    ).body.data;
    expect(renamed).toMatchObject({ name: "Pak Ahmad", code: created.code });
    expect(renamed.sentAt).not.toBeNull();

    const renumbered: GuestItem = (
      await agent.put(`${base(id)}/${created.id}`).set("Origin", FRONTEND_ORIGIN).send({ name: "Pak Ahmad", phone: "081234567899" }).expect(200)
    ).body.data;
    expect(renumbered).toMatchObject({ phone: "6281234567899", code: created.code, sentAt: null });
  });

  it("refuses an edit to a number another guest has", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await addGuest(agent, id, "Ahmad", "081234567890").expect(201);
    const siti: GuestItem = (await addGuest(agent, id, "Siti", "081234567891").expect(201)).body.data;
    await agent.put(`${base(id)}/${siti.id}`).set("Origin", FRONTEND_ORIGIN).send({ name: "Siti", phone: "081234567890" }).expect(409);
  });

  it("deletes one guest and several at once, ignoring ids of another invitation (rules 26–27)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const other = await invitation(agent, "citra-dodi");
    const a: GuestItem = (await addGuest(agent, id, "A", "081234567890").expect(201)).body.data;
    const b: GuestItem = (await addGuest(agent, id, "B", "081234567891").expect(201)).body.data;
    const c: GuestItem = (await addGuest(agent, id, "C", "081234567892").expect(201)).body.data;
    const foreign: GuestItem = (await addGuest(agent, other, "X", "081234567890").expect(201)).body.data;

    await agent.delete(`${base(id)}/${a.id}`).set("Origin", FRONTEND_ORIGIN).expect(204);
    await agent.delete(`${base(id)}/${a.id}`).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.delete(`${base(id)}/${foreign.id}`).set("Origin", FRONTEND_ORIGIN).expect(404);

    const res = await agent
      .post(`${base(id)}/bulk-delete`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ ids: [b.id, c.id, foreign.id] })
      .expect(200);
    expect(res.body.data).toEqual({ deleted: 2 });
    expect(await prisma.guest.count({ where: { invitationId: other } })).toBe(1);
  });

  it("answers 404 for the demo invitation, an unknown invitation and a malformed id (rule 23)", async () => {
    const agent = await loggedInAgent();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await agent.get(base(demo.id)).expect(404);
    await addGuest(agent, demo.id, "A", "081234567890").expect(404);
    await agent.get(base("0193a3c4-0000-7000-8000-000000000000")).expect(404);
    await agent.get(base("bukan-id")).expect(404);
    await agent.put(`${base("bukan-id")}/bukan-id`).set("Origin", FRONTEND_ORIGIN).send({}).expect(404);
  });

  it("needs an admin login", async () => {
    await request(createApp()).get(base("0193a3c4-0000-7000-8000-000000000000")).expect(401);
  });

  it("refuses a new guest at the limit of 1,000 (rule 6)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await seedGuests(id, 1000);
    const res = await addGuest(agent, id, "Satu lagi", "089999999999").expect(409);
    expect(res.body.error.message).toMatch(/batas 1\.000 tamu/);
  });
});

describe("POST …/guests/import", () => {
  it("saves 290 of 300 rows and reports the 10 bad ones with Excel row numbers (§10)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const lines = ["nama;nomor_hp"];
    for (let i = 0; i < 300; i++) {
      if (i % 30 === 0) lines.push(`Tamu ${i};12345`); // 10 bad numbers
      else lines.push(`Tamu ${i};0812${String(i).padStart(8, "0")}`);
    }

    const res = await importCsv(agent, id, lines.join("\r\n")).expect(200);
    const result: GuestImportResult = res.body.data;
    expect(result.imported).toBe(290);
    expect(result.failed).toHaveLength(10);
    expect(result.failed[0]).toEqual({ row: 2, name: "Tamu 0", phone: "12345", reason: expect.stringMatching(/tidak valid/) });
    expect(await prisma.guest.count({ where: { invitationId: id, source: "CSV_ADMIN" } })).toBe(290);

    // Rule 16: rows of one import are listed in file order.
    const list: GuestListPage = (await agent.get(`${base(id)}?pageSize=3`).expect(200)).body.data;
    expect(list.items.map((g) => g.name)).toEqual(["Tamu 1", "Tamu 2", "Tamu 3"]);
  });

  it("reports duplicates in the file, numbers already registered, and rows over the limit (rule 15)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await seedGuests(id, 998);
    await addGuest(agent, id, "Sudah ada", "081234567890").expect(201);

    const csv = [
      "nama,nomor_hp",
      "Baru 1,089900000001",
      "Sama,+62 899 0000 0001",
      "Sudah ada,0812-3456-7890",
      "Baru 2,089900000002",
    ].join("\n");
    const result: GuestImportResult = (await importCsv(agent, id, csv).expect(200)).body.data;
    expect(result.imported).toBe(1);
    expect(result.failed.map((f) => [f.row, f.reason])).toEqual([
      [3, "Nomor duplikat di file (sama dengan baris 2)"],
      [4, GUEST_PHONE_TAKEN_MESSAGE],
      [5, GUEST_LIMIT_MESSAGE],
    ]);
    expect(await prisma.guest.count({ where: { invitationId: id } })).toBe(1000);
  });

  it("reads a Windows-1252 file from Excel", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const bytes = Buffer.from("nama;nomor_hp\r\nAndr\xe9 \xc9sa;081234567890\r\n", "latin1");
    await importCsv(agent, id, bytes).expect(200);
    const guest = await prisma.guest.findFirstOrThrow({ where: { invitationId: id } });
    expect(guest.name).toBe("André Ésa");
  });

  it("refuses a file without the columns, a non-CSV file, a missing file and a file over 1 MB", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);

    const noHeader = await importCsv(agent, id, "Ahmad,081234567890\n").expect(422);
    expect(noHeader.body.error.message).toMatch(/^Kolom nama dan nomor_hp tidak ditemukan/);
    expect(noHeader.body.error.details).toEqual([{ path: "file", message: noHeader.body.error.message }]);

    await importCsv(agent, id, "nama,nomor_hp\nA,081234567890\n", "tamu.xlsx").expect(422);
    await agent.post(`${base(id)}/import`).set("Origin", FRONTEND_ORIGIN).field("x", "y").expect(422);
    await importCsv(agent, id, `nama,nomor_hp\n${"a".repeat(1024 * 1024)}`).expect(413);
    expect(await prisma.guest.count()).toBe(0);
  });

  it("never lets two imports at once go over the limit (rule 6)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await seedGuests(id, 990);
    const csvOf = (prefix: string) =>
      ["nama,nomor_hp", ...Array.from({ length: 10 }, (_, i) => `${prefix}${i},08${prefix === "a" ? "77" : "88"}0000000${i}`)].join("\n");

    const [a, b] = await Promise.all([importCsv(agent, id, csvOf("a")), importCsv(agent, id, csvOf("b"))]);
    const imported = (a.body.data as GuestImportResult).imported + (b.body.data as GuestImportResult).imported;
    expect(imported).toBe(10);
    expect(await prisma.guest.count({ where: { invitationId: id } })).toBe(1000);
  });

  it("serves the example CSV with a BOM", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const res = await agent.get(`${base(id)}/import-template.csv`).buffer(true).parse((r, done) => {
      const chunks: Buffer[] = [];
      r.on("data", (chunk: Buffer) => chunks.push(chunk));
      r.on("end", () => done(null, Buffer.concat(chunks)));
    }).expect(200);
    expect(res.headers["content-type"]).toMatch(/^text\/csv/);
    expect(res.headers["content-disposition"]).toMatch(/contoh-daftar-tamu\.csv/);
    const text = (res.body as Buffer).toString("utf8");
    expect(text.startsWith("﻿nama,nomor_hp\r\n")).toBe(true);
    // The example imports cleanly.
    const result: GuestImportResult = (await importCsv(agent, id, res.body as Buffer).expect(200)).body.data;
    expect(result).toEqual({ imported: 2, failed: [] });
  });
});

describe("customer actor (rules 23–24, route in fitur 11)", () => {
  it("may change guests while the invitation is active", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", activeData());
    const guest = await guestService.create(id, { name: "Ahmad", phone: "6281234567890" }, { kind: "customer" });
    expect(guest.source).toBe("CUSTOMER");
    const result = await guestService.importCsv(id, Buffer.from("nama,nomor_hp\nB,081234567891\n"), { kind: "customer" });
    expect(result.imported).toBe(1);
    expect(await prisma.guest.count({ where: { source: "CSV_CUSTOMER" } })).toBe(1);
  });

  it("can only read once the invitation has ended", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { ...activeData(), endsAt: new Date(Date.now() - DAY_MS) });
    await seedGuests(id, 1);
    const customer = { kind: "customer" } as const;

    const page = await guestService.list(id, { sent: "all", rsvp: "all", page: 1, pageSize: 50, q: undefined }, customer);
    expect(page.total).toBe(1);
    const error = await serviceError(guestService.create(id, { name: "A", phone: "6281234567890" }, customer));
    expect(error).toMatchObject({ status: 403, message: GUEST_READ_ONLY_MESSAGE });
    expect(await serviceError(guestService.bulkDelete(id, { ids: [] }, customer))).toMatchObject({ status: 403 });
  });

  it("cannot see guests of a draft or inactive invitation; the admin can", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const query = { sent: "all", rsvp: "all", page: 1, pageSize: 50, q: undefined } as const;
    expect(await serviceError(guestService.list(id, query, { kind: "customer" }))).toMatchObject({ status: 403 });
    await expect(guestService.list(id, query, { kind: "admin" })).resolves.toMatchObject({ total: 0 });
  });
});

describe("personal link ?g= on the invitation page (rule 5)", () => {
  it("greets the guest by name; a code of another invitation does not match", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", activeData());
    const other = await invitation(agent, "citra-dodi", activeData());
    const guest: GuestItem = (await addGuest(agent, id, "Pak Ahmad", "081234567890").expect(201)).body.data;
    const foreign: GuestItem = (await addGuest(agent, other, "Bu Citra", "081234567891").expect(201)).body.data;

    const page = await request(createApp()).get(`/api/public/invitations/budi-ani?g=${guest.code}`).expect(200);
    expect(page.body.data.guest).toEqual({ name: "Pak Ahmad", code: guest.code, rsvp: null, wish: null });
    const wrong = await request(createApp()).get(`/api/public/invitations/budi-ani?g=${foreign.code}`).expect(200);
    expect(wrong.body.data.guest).toBeNull();
  });
});
