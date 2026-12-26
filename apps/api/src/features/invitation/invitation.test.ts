import {
  RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
  SLUG_LOCKED_MESSAGE,
  SLUG_TAKEN_MESSAGE,
  createDefaultContent,
  pernikahan,
  templates,
  toWibDate,
  type InvitationDetail,
  type TemplateMeta,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";
import {
  DELETE_CONFIRM_MISMATCH_MESSAGE,
  EDIT_CONFLICT_MESSAGE,
  ENDS_AT_PAST_MESSAGE,
  ENDS_AT_REQUIRED_MESSAGE,
  ENDS_AT_REQUIRED_WHILE_ACTIVE_MESSAGE,
  TEMPLATE_NOT_SELECTABLE_MESSAGE,
  TEMPLATE_UNAVAILABLE_MESSAGE,
} from "./invitation.service";

type Agent = ReturnType<typeof request.agent>;

const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (days: number) => toWibDate(new Date(Date.now() + days * DAY_MS));

/** A second template of the same category, so template changes can be tested. */
const secondTemplate = { ...templates[0]!, slug: "dummy-uji", name: "Dummy Uji" } satisfies TemplateMeta;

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

/** Templates in the database; elegan-01 active, dummy-uji inactive (price set). */
async function setupTemplates() {
  await syncTemplates([...templates, secondTemplate]);
  await prisma.template.update({ where: { slug: "elegan-01" }, data: { price: 150_000, isActive: true } });
  await prisma.template.update({ where: { slug: "dummy-uji" }, data: { price: 100_000 } });
}

const send = {
  post: (agent: Agent, url: string, body: object = {}) => agent.post(url).set("Origin", FRONTEND_ORIGIN).send(body),
  put: (agent: Agent, url: string, body: object) => agent.put(url).set("Origin", FRONTEND_ORIGIN).send(body),
  delete: (agent: Agent, url: string, body: object) => agent.delete(url).set("Origin", FRONTEND_ORIGIN).send(body),
};

async function createInvitation(agent: Agent, overrides: object = {}): Promise<InvitationDetail> {
  const res = await send
    .post(agent, "/api/admin/invitations", {
      categoryCode: "pernikahan",
      templateSlug: "elegan-01",
      slug: "budi-ani",
      ...overrides,
    })
    .expect(201);
  return res.body.data;
}

/** Content that passes full validation: the demo content without the gallery (which needs uploaded media). */
function completeContent() {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  return content;
}

function settingsOf(invitation: InvitationDetail, changes: object = {}) {
  return {
    templateSlug: invitation.templateSlug,
    slug: invitation.slug,
    endsAt: invitation.endsAt ? toWibDate(invitation.endsAt) : null,
    rsvpDeadline: invitation.rsvpDeadline ? toWibDate(invitation.rsvpDeadline) : null,
    rsvpMaxPax: invitation.rsvpMaxPax,
    musicId: invitation.musicId,
    musicEnabled: invitation.musicEnabled,
    customerName: invitation.customerName,
    customerPhone: invitation.customerPhone,
    updatedAt: invitation.updatedAt,
    ...changes,
  };
}

function saveContent(agent: Agent, invitation: InvitationDetail, content: unknown) {
  return send.put(agent, `/api/admin/invitations/${invitation.id}/content`, {
    content,
    updatedAt: invitation.updatedAt,
  });
}

function saveSettings(agent: Agent, invitation: InvitationDetail, changes: object = {}) {
  return send.put(agent, `/api/admin/invitations/${invitation.id}/settings`, settingsOf(invitation, changes));
}

/** A draft with complete content and an end date in 30 days, ready to activate. */
async function activatableInvitation(agent: Agent, overrides: object = {}): Promise<InvitationDetail> {
  const created = await createInvitation(agent, overrides);
  const withContent = (await saveContent(agent, created, completeContent()).expect(200)).body.data;
  return (await saveSettings(agent, withContent, { endsAt: inDays(30) }).expect(200)).body.data;
}

function activate(agent: Agent, invitation: InvitationDetail) {
  return send.post(agent, `/api/admin/invitations/${invitation.id}/activate`);
}

async function getDetail(agent: Agent, id: string): Promise<InvitationDetail> {
  return (await agent.get(`/api/admin/invitations/${id}`).expect(200)).body.data;
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe("POST /api/admin/invitations", () => {
  it("requires a logged-in admin", async () => {
    await request(createApp()).post("/api/admin/invitations").set("Origin", FRONTEND_ORIGIN).send({}).expect(401);
  });

  it("creates a draft with the category's default content and a preview link", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();

    const invitation = await createInvitation(agent, {
      slug: " Budi-Ani ",
      customerName: "Ibu Sari",
      customerPhone: "0812-3456-7890",
    });

    expect(invitation).toMatchObject({
      isDemo: false,
      categoryCode: "pernikahan",
      categoryLabel: "Pernikahan",
      templateSlug: "elegan-01",
      templateName: "Gading Kencana",
      templateAvailable: true,
      slug: "budi-ani",
      slugLocked: false,
      title: "",
      eventDate: null,
      status: "DRAFT",
      effectiveStatus: "DRAF",
      endsAt: null,
      activatedAt: null,
      rsvpMaxPax: 2,
      customerName: "Ibu Sari",
      customerPhone: "6281234567890",
      publicUrl: "http://localhost:3000/budi-ani",
    });
    expect(invitation.content).toEqual(createDefaultContent(pernikahan));
    expect(invitation.previewUrl).toMatch(/^http:\/\/localhost:3000\/preview\/[A-Za-z0-9_-]{24}$/);
    expect(await getDetail(agent, invitation.id)).toEqual(invitation);
  });

  it.each([
    ["an inactive template", { templateSlug: "dummy-uji" }, "templateSlug", TEMPLATE_NOT_SELECTABLE_MESSAGE],
    ["an unknown template", { templateSlug: "tidak-ada" }, "templateSlug", TEMPLATE_NOT_SELECTABLE_MESSAGE],
    ["an unknown category", { categoryCode: "khitanan" }, "categoryCode", "Kategori tidak ditemukan"],
    ["a reserved slug", { slug: "admin" }, "slug", "Slug ini dipakai oleh sistem, pilih slug lain"],
    ["a slug that is too short", { slug: "ab" }, "slug", "Slug minimal 3 karakter"],
    ["an invalid phone", { customerPhone: "12345" }, "customerPhone", expect.stringContaining("Nomor WA tidak valid")],
  ])("rejects %s", async (_case, overrides, path, message) => {
    await setupTemplates();
    const agent = await loggedInAgent();

    const res = await send
      .post(agent, "/api/admin/invitations", {
        categoryCode: "pernikahan",
        templateSlug: "elegan-01",
        slug: "budi-ani",
        ...overrides,
      })
      .expect(422);

    expect(res.body.error.details).toEqual([{ path, message }]);
    expect(await prisma.invitation.count()).toBe(0);
  });

  it("rejects a slug that is already used, with a clear message", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    await createInvitation(agent);

    const res = await send
      .post(agent, "/api/admin/invitations", { categoryCode: "pernikahan", templateSlug: "elegan-01", slug: "budi-ani" })
      .expect(409);

    expect(res.body.error).toEqual({
      code: "CONFLICT",
      message: SLUG_TAKEN_MESSAGE,
      details: [{ path: "slug", message: SLUG_TAKEN_MESSAGE }],
    });
  });
});

describe("GET /api/admin/invitations/check-slug", () => {
  it("tells whether a slug can be used", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const check = async (query: string) =>
      (await agent.get(`/api/admin/invitations/check-slug?${query}`).expect(200)).body.data;

    expect(await check("slug=andi-sinta")).toEqual({ available: true });
    expect(await check("slug=Budi-Ani")).toEqual({ available: false, reason: SLUG_TAKEN_MESSAGE });
    expect(await check(`slug=budi-ani&invitationId=${invitation.id}`)).toEqual({ available: true });
    expect(await check("slug=kelola")).toEqual({
      available: false,
      reason: "Slug ini dipakai oleh sistem, pilih slug lain",
    });
  });
});

describe("GET /api/admin/invitations", () => {
  it("lists invitations without the demo, newest first, with filters, search and paging", async () => {
    await setupTemplates();
    await syncCategories(); // creates the demo invitation
    const agent = await loggedInAgent();
    const draft = await createInvitation(agent, { slug: "draf-satu", customerName: "Pak Joko" });
    const active = await activatableInvitation(agent, { slug: "aktif-dua" });
    await activate(agent, active).expect(200);
    const ended = await activatableInvitation(agent, { slug: "berakhir-tiga" });
    await activate(agent, ended).expect(200);
    await prisma.invitation.update({ where: { id: ended.id }, data: { endsAt: new Date(Date.now() - 1000) } });

    const list = async (query = "") => (await agent.get(`/api/admin/invitations${query}`).expect(200)).body.data;

    const all = await list();
    expect(all.total).toBe(3);
    expect(all.items.map((item: { slug: string }) => item.slug)).toEqual(["berakhir-tiga", "aktif-dua", "draf-satu"]);
    expect(all.items[1]).toMatchObject({
      slug: "aktif-dua",
      title: "Budi & Ani",
      templateName: "Gading Kencana",
      effectiveStatus: "AKTIF",
      eventDate: pernikahan.demoContent.cover.data.tanggalUtama,
    });

    const slugsOf = async (query: string) =>
      (await list(query)).items.map((item: { slug: string }) => item.slug);
    expect(await slugsOf("?status=DRAF")).toEqual(["draf-satu"]);
    expect(await slugsOf("?status=AKTIF")).toEqual(["aktif-dua"]);
    expect(await slugsOf("?status=BERAKHIR")).toEqual(["berakhir-tiga"]);
    expect(await slugsOf("?status=NONAKTIF")).toEqual([]);
    expect(await slugsOf("?q=joko")).toEqual(["draf-satu"]);
    expect(await slugsOf("?q=BUDI")).toEqual(["berakhir-tiga", "aktif-dua"]);
    expect(await slugsOf("?category=khitanan")).toEqual([]);

    const page2 = await list("?page=2&pageSize=2");
    expect(page2).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    expect(page2.items.map((item: { id: string }) => item.id)).toEqual([draft.id]);
  });

  it("rejects an unknown status filter", async () => {
    const agent = await loggedInAgent();
    await agent.get("/api/admin/invitations?status=ACTIVE").expect(422);
  });
});

describe("PUT /api/admin/invitations/:id/content", () => {
  it("saves a draft with required fields still empty and recomputes title and event date", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const content = createDefaultContent(pernikahan);
    content.mempelai.data.pria.namaPanggilan = "  Budi ";
    content.cover.data.tanggalUtama = "2027-02-14";

    const res = await saveContent(agent, invitation, content).expect(200);

    expect(res.body.data).toMatchObject({ title: "Budi", eventDate: "2027-02-14" });
    expect(res.body.data.content.mempelai.data.pria.namaPanggilan).toBe("Budi"); // stored trimmed
    expect(res.body.data.updatedAt).not.toBe(invitation.updatedAt);
  });

  it("still checks formats in a draft and reports the section", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const content = createDefaultContent(pernikahan);
    content.acara.data.items = [{ ...completeContent().acara.data.items[0]!, linkMaps: "https://example.com" }];

    const res = await saveContent(agent, invitation, content).expect(422);

    expect(res.body.error).toMatchObject({ code: "VALIDATION_ERROR", message: "Konten tidak valid" });
    expect(res.body.error.details).toEqual([
      { path: "acara.items.0.linkMaps", section: "acara", message: "Harus link Google Maps" },
    ]);
  });

  it("refuses to disable a required section", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const content = createDefaultContent(pernikahan);
    content.mempelai.enabled = false;

    const res = await saveContent(agent, invitation, content).expect(422);
    expect(res.body.error.details).toEqual([
      { path: "mempelai.enabled", section: "mempelai", message: "Section ini wajib aktif" },
    ]);
  });

  it("keeps the data of a disabled section", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const content = completeContent();
    content.love_story.enabled = false;

    const saved = (await saveContent(agent, invitation, content).expect(200)).body.data;

    expect(saved.content.love_story).toEqual({ enabled: false, data: pernikahan.demoContent.love_story.data });
  });

  it("uses full validation for an active invitation, also once it has ended, and draft once inactive", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await activate(agent, invitation).expect(200);
    const incomplete = completeContent();
    incomplete.mempelai.data.wanita.namaLengkap = "";

    let current = await getDetail(agent, invitation.id);
    const active = await saveContent(agent, current, incomplete).expect(422);
    expect(active.body.error.message).toBe("Konten belum lengkap");
    expect(active.body.error.details).toEqual([
      { path: "mempelai.wanita.namaLengkap", section: "mempelai", message: "Wajib diisi" },
    ]);

    await prisma.invitation.update({ where: { id: invitation.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    current = await getDetail(agent, invitation.id);
    expect(current.effectiveStatus).toBe("BERAKHIR");
    await saveContent(agent, current, incomplete).expect(422);

    await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(200);
    current = await getDetail(agent, invitation.id);
    await saveContent(agent, current, incomplete).expect(200);
  });

  it("refuses a save based on an outdated version (another admin saved first)", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await saveContent(agent, invitation, completeContent()).expect(200);

    const res = await saveContent(agent, invitation, createDefaultContent(pernikahan)).expect(409);

    expect(res.body.error).toEqual({ code: "EDIT_CONFLICT", message: EDIT_CONFLICT_MESSAGE });
    expect((await getDetail(agent, invitation.id)).title).toBe("Budi & Ani");
  });

  it("returns 404 for an unknown or malformed id", async () => {
    const agent = await loggedInAgent();
    const body = { content: {}, updatedAt: new Date().toISOString() };
    await send.put(agent, "/api/admin/invitations/019b0000-0000-7000-8000-000000000000/content", body).expect(404);
    await send.put(agent, "/api/admin/invitations/bukan-uuid/content", body).expect(404);
  });
});

describe("PUT /api/admin/invitations/:id/settings", () => {
  it("stores the picked days as 23:59:59 WIB and the other settings", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const res = await saveSettings(agent, invitation, {
      endsAt: "2027-03-31",
      rsvpDeadline: "2027-03-20",
      rsvpMaxPax: 5,
      customerName: "Budi",
      customerPhone: "+62 812-1111-2222",
    }).expect(200);

    expect(res.body.data).toMatchObject({
      endsAt: "2027-03-31T16:59:59.000Z",
      rsvpDeadline: "2027-03-20T16:59:59.000Z",
      rsvpMaxPax: 5,
      customerName: "Budi",
      customerPhone: "6281211112222",
    });
  });

  it("allows an end date in the past for a draft", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    await saveSettings(agent, invitation, { endsAt: inDays(-3) }).expect(200);
  });

  it("rejects an RSVP deadline after the end date", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const res = await saveSettings(agent, invitation, { endsAt: "2027-03-31", rsvpDeadline: "2027-04-01" }).expect(422);
    expect(res.body.error.details).toEqual([{ path: "rsvpDeadline", message: RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE }]);
  });

  it("changes the slug of a draft, but locks it once the invitation was activated", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    const renamed = (await saveSettings(agent, invitation, { slug: "budi-dan-ani" }).expect(200)).body.data;
    expect(renamed.slug).toBe("budi-dan-ani");

    await activate(agent, renamed).expect(200);
    await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(200);
    const inactive = await getDetail(agent, invitation.id);
    expect(inactive.slugLocked).toBe(true);

    const res = await saveSettings(agent, inactive, { slug: "budi-ani-baru" }).expect(422);
    expect(res.body.error.details).toEqual([{ path: "slug", message: SLUG_LOCKED_MESSAGE }]);
  });

  it("only allows active templates, plus keeping the current one after it was deactivated", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const inactive = await saveSettings(agent, invitation, { templateSlug: "dummy-uji" }).expect(422);
    expect(inactive.body.error.details).toEqual([{ path: "templateSlug", message: TEMPLATE_NOT_SELECTABLE_MESSAGE }]);

    await prisma.template.update({ where: { slug: "elegan-01" }, data: { isActive: false } });
    const kept = await saveSettings(agent, invitation, { rsvpMaxPax: 3 }).expect(200);
    expect(kept.body.data).toMatchObject({ templateSlug: "elegan-01", rsvpMaxPax: 3 });

    await prisma.template.update({ where: { slug: "dummy-uji" }, data: { isActive: true } });
    const changed = (await saveSettings(agent, kept.body.data, { templateSlug: "dummy-uji" }).expect(200)).body.data;
    expect(changed.templateSlug).toBe("dummy-uji");
    // The old template is inactive now, so it cannot be picked again.
    await saveSettings(agent, changed, { templateSlug: "elegan-01" }).expect(422);
  });

  it("refuses to clear the end date of an active invitation", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await activate(agent, invitation).expect(200);

    const res = await saveSettings(agent, await getDetail(agent, invitation.id), { endsAt: null }).expect(422);
    expect(res.body.error.details).toEqual([{ path: "endsAt", message: ENDS_AT_REQUIRED_WHILE_ACTIVE_MESSAGE }]);
  });

  it("turns an ended invitation active again when the end date moves to the future", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await activate(agent, invitation).expect(200);
    const ended = (await saveSettings(agent, await getDetail(agent, invitation.id), { endsAt: inDays(-1) }).expect(200))
      .body.data;
    expect(ended.effectiveStatus).toBe("BERAKHIR");

    const res = await saveSettings(agent, ended, { endsAt: inDays(10) }).expect(200);
    expect(res.body.data.effectiveStatus).toBe("AKTIF");
  });

  it("refuses an outdated version and the demo invitation", async () => {
    await setupTemplates();
    await syncCategories();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    await saveSettings(agent, invitation, { rsvpMaxPax: 4 }).expect(200);
    const stale = await saveSettings(agent, invitation, { rsvpMaxPax: 6 }).expect(409);
    expect(stale.body.error.code).toBe("EDIT_CONFLICT");

    const demo = (await agent.get("/api/admin/categories/pernikahan/demo").expect(200)).body.data;
    await send.put(agent, `/api/admin/invitations/${demo.id}/settings`, settingsOf(invitation)).expect(409);
  });
});

describe("POST /api/admin/invitations/:id/activate", () => {
  it("lists every problem at once: content per section and the missing end date", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const res = await activate(agent, invitation).expect(422);

    expect(res.body.error.message).toBe("Undangan belum bisa diaktifkan");
    const details: { path: string; section?: string }[] = res.body.error.details;
    expect(details).toContainEqual({ path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" });
    expect(details).toContainEqual({ path: "endsAt", message: ENDS_AT_REQUIRED_MESSAGE });
    // Every content problem names its section, so the form can mark that panel red.
    expect(details.filter((detail) => detail.path !== "endsAt").every((detail) => detail.section)).toBe(true);
    expect((await getDetail(agent, invitation.id)).status).toBe("DRAFT");
  });

  it("rejects an end date that has passed and a template removed from code", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await saveSettings(agent, invitation, { endsAt: inDays(-1) }).expect(200);
    await syncTemplates([]); // elegan-01 removed from code

    const res = await activate(agent, invitation).expect(422);

    expect(res.body.error.details).toEqual([
      { path: "endsAt", message: ENDS_AT_PAST_MESSAGE },
      { path: "templateSlug", message: TEMPLATE_UNAVAILABLE_MESSAGE },
    ]);
  });

  it("creates the portal link and an encrypted 6-digit PIN on the first activation", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);

    const res = await activate(agent, invitation).expect(200);

    const { pin, portalUrl, publicUrl, firstActivation, invitation: activated } = res.body.data;
    expect(pin).toMatch(/^\d{6}$/);
    expect(portalUrl).toMatch(/^http:\/\/localhost:3000\/kelola\/[A-Za-z0-9_-]{24}$/);
    expect(publicUrl).toBe("http://localhost:3000/budi-ani");
    expect(firstActivation).toBe(true);
    expect(activated).toMatchObject({ status: "ACTIVE", effectiveStatus: "AKTIF", slugLocked: true });

    const row = await prisma.invitation.findUniqueOrThrow({ where: { id: invitation.id } });
    expect(row.portalPinEncrypted).not.toContain(pin);
    expect(row.activatedAt).not.toBeNull();

    const access = (await agent.get(`/api/admin/invitations/${invitation.id}/portal`).expect(200)).body.data;
    expect(access).toEqual({ previewUrl: invitation.previewUrl, publicUrl, portalUrl, pin });
  });

  it("validates again on reactivation and keeps the same link and PIN", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    const first = (await activate(agent, invitation).expect(200)).body.data;
    await activate(agent, invitation).expect(409); // already active
    await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(200);

    const incomplete = completeContent();
    incomplete.cover.data.tanggalUtama = "";
    await saveContent(agent, await getDetail(agent, invitation.id), incomplete).expect(200); // draft rules while inactive
    const refused = await activate(agent, invitation).expect(422);
    expect(refused.body.error.details).toEqual([
      { path: "cover.tanggalUtama", section: "cover", message: "Wajib diisi" },
    ]);

    await saveContent(agent, await getDetail(agent, invitation.id), completeContent()).expect(200);
    const second = (await activate(agent, invitation).expect(200)).body.data;
    expect(second).toMatchObject({ firstActivation: false, pin: first.pin, portalUrl: first.portalUrl });
    const row = await prisma.invitation.findUniqueOrThrow({ where: { id: invitation.id } });
    expect(row.activatedAt?.toISOString()).toBe(first.invitation.activatedAt);
  });
});

describe("POST /api/admin/invitations/:id/deactivate", () => {
  it("deactivates an active invitation and refuses a draft", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(409);
    await activate(agent, invitation).expect(200);

    const res = await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(200);

    expect(res.body.data).toMatchObject({ status: "INACTIVE", effectiveStatus: "NONAKTIF" });
    expect(res.body.data.content).toEqual(invitation.content); // nothing is deleted
  });
});

describe("DELETE /api/admin/invitations/:id", () => {
  it("deletes a draft after the slug was typed correctly", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const wrong = await send.delete(agent, `/api/admin/invitations/${invitation.id}`, { confirmSlug: "budi" }).expect(422);
    expect(wrong.body.error.details).toEqual([{ path: "confirmSlug", message: DELETE_CONFIRM_MISMATCH_MESSAGE }]);

    await send.delete(agent, `/api/admin/invitations/${invitation.id}`, { confirmSlug: "budi-ani" }).expect(204);
    expect(await prisma.invitation.count()).toBe(0);
  });

  it("refuses an active invitation, but deletes it once inactive", async () => {
    await setupTemplates();
    const agent = await loggedInAgent();
    const invitation = await activatableInvitation(agent);
    await activate(agent, invitation).expect(200);

    await send.delete(agent, `/api/admin/invitations/${invitation.id}`, { confirmSlug: "budi-ani" }).expect(409);
    await send.post(agent, `/api/admin/invitations/${invitation.id}/deactivate`).expect(200);
    await send.delete(agent, `/api/admin/invitations/${invitation.id}`, { confirmSlug: "budi-ani" }).expect(204);
  });
});

describe("demo invitation", () => {
  it("is created once per category by the sync, from demoContent, and never overwritten", async () => {
    const first = await syncCategories();
    expect(first.demoCreated).toEqual(["pernikahan"]);
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    expect(demo).toMatchObject({
      categoryCode: "pernikahan",
      slug: null,
      templateSlug: null,
      previewToken: null,
      title: "Budi & Ani",
    });

    await prisma.invitation.update({ where: { id: demo.id }, data: { title: "Diubah admin" } });
    expect((await syncCategories()).demoCreated).toEqual([]);
    expect(await prisma.invitation.count({ where: { isDemo: true } })).toBe(1);
    expect((await prisma.invitation.findUniqueOrThrow({ where: { id: demo.id } })).title).toBe("Diubah admin");
  });

  it("allows only one demo per category in the database", async () => {
    await syncCategories();
    await expect(
      prisma.invitation.create({ data: { isDemo: true, categoryCode: "pernikahan", content: {} } }),
    ).rejects.toThrow();
  });

  it("is edited with draft validation, cannot be deleted and is linked from the category list", async () => {
    await syncCategories();
    const agent = await loggedInAgent();
    const demo: InvitationDetail = (await agent.get("/api/admin/categories/pernikahan/demo").expect(200)).body.data;
    expect(demo).toMatchObject({ isDemo: true, slug: null, previewUrl: null, publicUrl: null });

    const content = structuredClone(pernikahan.demoContent);
    content.mempelai.data.pria.namaLengkap = ""; // incomplete is fine for the demo
    const saved = await saveContent(agent, demo, content).expect(200);
    expect(saved.body.data.isDemo).toBe(true);

    await send.delete(agent, `/api/admin/invitations/${demo.id}`, { confirmSlug: "" }).expect(409);
    await send.post(agent, `/api/admin/invitations/${demo.id}/activate`).expect(409);

    const categories = (await agent.get("/api/admin/categories").expect(200)).body.data;
    expect(categories[0].demoInvitationId).toBe(demo.id);
    await agent.get("/api/admin/categories/khitanan/demo").expect(404);
  });
});

describe("template usage", () => {
  it("counts the invitations using each template", async () => {
    await setupTemplates();
    await syncCategories();
    const agent = await loggedInAgent();
    await createInvitation(agent, { slug: "satu-satu" });
    await createInvitation(agent, { slug: "dua-dua" });

    const res = await agent.get("/api/admin/templates").expect(200);
    const usage = Object.fromEntries(
      res.body.data.map((row: { slug: string; usedCount: number }) => [row.slug, row.usedCount]),
    );
    expect(usage).toEqual({ "elegan-01": 2, "modern-01": 0, "monokrom-01": 0, "botani-01": 0, "mawar-merah-01": 0, "gunung-01": 0, "wayang-01": 0, "neo-city-01": 0, "senja-jakarta": 0, "sutra-merona": 0, "langit-biru": 0, "dummy-uji": 0 });
  });
});
