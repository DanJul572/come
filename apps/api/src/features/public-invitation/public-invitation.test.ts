import { randomUUID } from "node:crypto";
import {
  DEFAULT_PAGE_TITLE,
  MUSIC_NOT_SELECTABLE_MESSAGE,
  MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE,
  getTemplateAssetUrl,
  pernikahan,
  templates,
  type InvitationDetail,
  type PublicInvitationView,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { ensureDemoInvitations } from "../invitation";
import { syncTemplates } from "../template";

type Agent = ReturnType<typeof request.agent>;

const DAY_MS = 24 * 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;
const DEFAULT_OG_IMAGE = getTemplateAssetUrl(TEMPLATE, "ogDefault");

/** Values that must never appear in a public response (rule 2). */
const SECRET = {
  customerName: "Pemesan Rahasia",
  customerPhone: "6281234567890",
  waMessage: "Pesan WA rahasia",
};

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

function api() {
  return request(createApp());
}

/** The demo content (complete), with the gallery off and a hidden video that holds data. */
function completeContent() {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  content.video = { enabled: false, data: { urlYoutube: "https://www.youtube.com/watch?v=RAHASIA0001" } };
  return content;
}

/** An invitation created through the admin API, then put in the wanted state directly. */
async function invitation(agent: Agent, data: Prisma.InvitationUpdateInput = {}, slug = "budi-ani") {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug, customerName: SECRET.customerName })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  const content = completeContent();
  return prisma.invitation.update({
    where: { id: created.id },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
      title: pernikahan.getTitle(content),
      customerPhone: SECRET.customerPhone,
      waMessage: SECRET.waMessage,
      status: "ACTIVE",
      activatedAt: new Date(),
      endsAt: new Date(Date.now() + 30 * DAY_MS),
      portalToken: `portal-rahasia-${slug}`,
      ...data,
    },
  });
}

function createMusic(isActive = true) {
  return prisma.music.create({ data: { title: "Lagu", url: "https://contoh.com/lagu.mp3", isActive } });
}

beforeEach(async () => {
  await resetDatabase();
  await syncTemplates();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("GET /api/public/invitations/:slug", () => {
  it("sends the enabled sections and what the page needs, nothing internal (rules 1–3)", async () => {
    const agent = await loggedInAgent();
    const row = await invitation(agent);

    const res = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(res.headers["cache-control"]).toBe("no-store");

    const data = res.body.data as PublicInvitationView;
    expect(data).toMatchObject({
      view: "invitation",
      status: "AKTIF",
      categoryCode: "pernikahan",
      templateSlug: TEMPLATE,
      slug: "budi-ani",
      title: row.title,
      music: null,
      rsvp: { open: true, maxPax: 2 },
      guest: null,
      og: {
        title: `The Wedding of ${row.title}`,
        description: pernikahan.getOgDescription(completeContent()),
        image: DEFAULT_OG_IMAGE,
        imageWidth: 1200,
        imageHeight: 630,
      },
    });
    // Section data without the { enabled, data } wrapper; disabled sections are missing.
    expect(data.content["mempelai"]).toEqual(completeContent().mempelai.data);
    expect(data.content).not.toHaveProperty("video");
    expect(data.content).not.toHaveProperty("galeri");

    const body = JSON.stringify(res.body);
    for (const secret of [...Object.values(SECRET), "RAHASIA0001", row.portalToken!, row.previewToken!]) {
      expect(body).not.toContain(secret);
    }
    expect(Object.keys(data).sort()).toEqual(
      ["categoryCode", "content", "guest", "music", "og", "rsvp", "slug", "status", "templateSlug", "title", "view", "wishes"],
    );
  });

  it("is 404 for a draft, an unknown slug and a malformed slug", async () => {
    const agent = await loggedInAgent();
    await invitation(agent, { status: "DRAFT", activatedAt: null, endsAt: null });

    await api().get("/api/public/invitations/budi-ani").expect(404);
    await api().get("/api/public/invitations/tidak-ada").expect(404);
    await api().get("/api/public/invitations/Budi-Ani").expect(404);
    await api().get("/api/public/invitations/admin").expect(404);
  });

  it("only says that an inactive or ended invitation is closed (§6)", async () => {
    const agent = await loggedInAgent();
    await invitation(agent, { status: "INACTIVE" });
    await invitation(agent, { endsAt: new Date(Date.now() - DAY_MS) }, "sudah-lewat");

    const inactive = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(inactive.body.data).toEqual({
      view: "inactive",
      title: "Budi & Ani",
      pageTitle: "The Wedding of Budi & Ani",
    });
    const ended = await api().get("/api/public/invitations/sudah-lewat").expect(200);
    expect(ended.body.data).toEqual({ view: "ended", title: "Budi & Ani", pageTitle: "The Wedding of Budi & Ani" });
  });

  it("says the invitation is unavailable when its template was removed from code (A3)", async () => {
    const agent = await loggedInAgent();
    const row = await invitation(agent);
    await prisma.template.update({ where: { slug: TEMPLATE }, data: { isActive: false, isAvailable: false } });

    const res = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(res.body.data).toEqual({ view: "unavailable", title: row.title, pageTitle: `The Wedding of ${row.title}` });
    await api().get(`/api/public/preview/${row.previewToken}`).expect(200, {
      data: { view: "unavailable", title: row.title, pageTitle: `The Wedding of ${row.title}` },
    });
  });

  it("plays the chosen music only when switched on, also after it was deactivated (06 rule 3)", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(false);
    const row = await invitation(agent, { music: { connect: { id: music.id } }, musicEnabled: true });

    const on = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(on.body.data.music).toEqual({ url: music.url });

    await prisma.invitation.update({ where: { id: row.id }, data: { musicEnabled: false } });
    const off = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(off.body.data.music).toBeNull();
  });

  it("closes the RSVP when the section is off or the deadline passed (09 rule 3)", async () => {
    const agent = await loggedInAgent();
    const row = await invitation(agent, { rsvpDeadline: new Date(Date.now() - 1000), rsvpMaxPax: 5 });

    const passed = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(passed.body.data.rsvp).toEqual({ open: false, maxPax: 5 });

    const content = completeContent();
    content.rsvp.enabled = false;
    await prisma.invitation.update({
      where: { id: row.id },
      data: { rsvpDeadline: null, content: content as unknown as Prisma.InputJsonValue },
    });
    const off = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(off.body.data.rsvp.open).toBe(false);
    expect(off.body.data.content).not.toHaveProperty("rsvp");
  });

  it("uses the JPEG version of the cover photo for the link preview (rule 4)", async () => {
    const agent = await loggedInAgent();
    const row = await invitation(agent);
    const mediaId = randomUUID();
    await prisma.media.create({
      data: {
        id: mediaId,
        invitationId: row.id,
        path: `2026/12/${mediaId}.webp`,
        ogPath: `2026/12/${mediaId}-og.jpg`,
        width: 1600,
        height: 1200,
        sizeBytes: 1000,
      },
    });
    const content = completeContent();
    content.cover.data.foto = { mediaId, url: `/uploads/2026/12/${mediaId}.webp` };
    await prisma.invitation.update({ where: { id: row.id }, data: { content: content as unknown as Prisma.InputJsonValue } });

    const res = await api().get("/api/public/invitations/budi-ani").expect(200);
    expect(res.body.data.og.image).toBe(`/uploads/2026/12/${mediaId}-og.jpg`);
  });

  it("accepts ?g= without error; an unknown or malformed code gives no guest (A4)", async () => {
    const agent = await loggedInAgent();
    await invitation(agent);

    const valid = await api().get("/api/public/invitations/budi-ani?g=k7x2p9").expect(200);
    expect(valid.body.data.guest).toBeNull();
    const malformed = await api().get("/api/public/invitations/budi-ani?g=<b>andi</b>&g=x").expect(200);
    expect(malformed.body.data.guest).toBeNull();
  });
});

describe("GET /api/public/preview/:token", () => {
  it("shows the invitation in any status, a draft without a title included", async () => {
    const agent = await loggedInAgent();
    const row = await invitation(agent, { status: "DRAFT", activatedAt: null, endsAt: null, title: "" });

    const res = await api().get(`/api/public/preview/${row.previewToken}`).expect(200);
    expect(res.body.data).toMatchObject({ view: "invitation", status: "DRAF", guest: null });
    expect(res.body.data.og.title).toBe(DEFAULT_PAGE_TITLE);
    // D3: the form of a draft is open, so the customer sees it.
    expect(res.body.data.rsvp.open).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain(SECRET.customerName);

    await prisma.invitation.update({ where: { id: row.id }, data: { status: "INACTIVE" } });
    const inactive = await api().get(`/api/public/preview/${row.previewToken}`).expect(200);
    expect(inactive.body.data).toMatchObject({ view: "invitation", status: "NONAKTIF" });
  });

  it("is 404 for an unknown or malformed token", async () => {
    await api().get("/api/public/preview/tidak-ada-token-ini").expect(404);
    await api().get(`/api/public/preview/${"x".repeat(40)}`).expect(404);
  });
});

describe("GET /api/public/demo/:templateSlug", () => {
  it("shows the demo invitation of the template's category from the database (D1)", async () => {
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true, categoryCode: "pernikahan" } });
    const content = structuredClone(pernikahan.demoContent);
    content.mempelai.data.pria.namaPanggilan = "Diedit";
    await prisma.invitation.update({
      where: { id: demo.id },
      data: { content: content as unknown as Prisma.InputJsonValue, rsvpMaxPax: 4 },
    });

    const res = await api().get(`/api/public/demo/${TEMPLATE}`).expect(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.data).toMatchObject({
      view: "invitation",
      templateSlug: TEMPLATE,
      slug: null,
      guest: null,
      music: null,
      rsvp: { open: true, maxPax: 4 },
      og: { title: `Demo Undangan — ${templates[0]!.name}`, image: DEFAULT_OG_IMAGE },
    });
    expect(res.body.data.content.mempelai.pria.namaPanggilan).toBe("Diedit");
  });

  it("works for an inactive template and is 404 for a template that is not in code", async () => {
    await prisma.template.update({ where: { slug: TEMPLATE }, data: { isActive: false } });
    await api().get(`/api/public/demo/${TEMPLATE}`).expect(200);
    await api().get("/api/public/demo/tidak-ada").expect(404);
  });
});

describe("PUT /api/admin/categories/:code/demo/music", () => {
  const url = "/api/admin/categories/pernikahan/demo/music";
  const put = (agent: Agent, body: object, path = url) => agent.put(path).set("Origin", FRONTEND_ORIGIN).send(body);

  it("requires a logged-in admin", async () => {
    await request(createApp()).put(url).set("Origin", FRONTEND_ORIGIN).send({ musicId: null, musicEnabled: false }).expect(401);
  });

  it("sets the demo music, which the demo pages then play", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic();

    const res = await put(agent, { musicId: music.id, musicEnabled: true }).expect(200);
    expect(res.body.data).toMatchObject({ isDemo: true, musicId: music.id, musicEnabled: true });

    const demo = await api().get(`/api/public/demo/${TEMPLATE}`).expect(200);
    expect(demo.body.data.music).toEqual({ url: music.url });

    await put(agent, { musicId: null, musicEnabled: false }).expect(200);
    expect((await api().get(`/api/public/demo/${TEMPLATE}`).expect(200)).body.data.music).toBeNull();
  });

  it("follows 06 rule 11: a new music must be active, the saved one may stay when inactive", async () => {
    const agent = await loggedInAgent();
    const inactive = await createMusic(false);
    const invalid = await put(agent, { musicId: inactive.id, musicEnabled: true }).expect(422);
    expect(invalid.body.error.details).toEqual([{ path: "musicId", message: MUSIC_NOT_SELECTABLE_MESSAGE }]);
    await put(agent, { musicId: randomUUID(), musicEnabled: false }).expect(422);

    const active = await createMusic();
    await put(agent, { musicId: active.id, musicEnabled: true }).expect(200);
    await prisma.music.update({ where: { id: active.id }, data: { isActive: false } });
    await put(agent, { musicId: active.id, musicEnabled: false }).expect(200);

    const noMusic = await put(agent, { musicId: null, musicEnabled: true }).expect(422);
    expect(noMusic.body.error.details).toEqual([{ path: "musicEnabled", message: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE }]);
  });

  it("is 404 for an unknown category", async () => {
    const agent = await loggedInAgent();
    await put(agent, { musicId: null, musicEnabled: false }, "/api/admin/categories/tidak-ada/demo/music").expect(404);
  });
});
