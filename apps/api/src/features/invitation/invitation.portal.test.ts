import {
  MUSIC_NOT_SELECTABLE_MESSAGE,
  PORTAL_EDIT_CONFLICT_MESSAGE,
  PORTAL_MEDIA_QUOTA,
  PORTAL_MEDIA_QUOTA_MESSAGE,
  PORTAL_READ_ONLY_MESSAGE,
  RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
  SLUG_LOCKED_MESSAGE,
  addDays,
  endOfDayWib,
  pernikahan,
  templates,
  todayWib,
  type InvitationDetail,
  type PortalContent,
  type PortalMusicOption,
  type PortalSettings,
} from "@come/shared";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { encryptPin } from "../../shared/lib/crypto";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";

/** docs/features/15-konten-customer.md: content, settings, music and uploads from the portal. */

type Agent = ReturnType<typeof request.agent>;

sharp.cache(false);

const TEMPLATE = templates[0]!.slug;
const PIN = "042719";
const TOKEN = "CCCCCCCCCCCCCCCCCCCCCCCC";
const base = `/api/portal/${TOKEN}`;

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

function completeContent() {
  const content = structuredClone(pernikahan.demoContent);
  content.galeri.enabled = false;
  return content;
}

/** An ACTIVE invitation with a portal, ending in 30 days (stored as 23:59:59 WIB, like the admin's). */
async function portalInvitation(admin: Agent, data: Prisma.InvitationUpdateInput = {}): Promise<string> {
  const res = await admin
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug: "budi-ani" })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  const content = completeContent();
  await prisma.invitation.update({
    where: { id: created.id },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
      title: pernikahan.getTitle(content),
      eventDate: new Date(`${pernikahan.getEventDate(content)}T00:00:00.000Z`),
      status: "ACTIVE",
      activatedAt: new Date(),
      endsAt: endOfDayWib(addDays(todayWib(), 30)),
      portalToken: TOKEN,
      portalPinEncrypted: encryptPin(PIN),
      ...data,
    },
  });
  return created.id;
}

async function customerAgent(): Promise<Agent> {
  const agent = request.agent(createApp());
  await agent.post(`${base}/login`).set("Origin", FRONTEND_ORIGIN).send({ pin: PIN }).expect(204);
  return agent;
}

const put = (agent: Agent, path: string, body: object) => agent.put(`${base}${path}`).set("Origin", FRONTEND_ORIGIN).send(body);

async function getContent(agent: Agent): Promise<PortalContent> {
  return (await agent.get(`${base}/content`).expect(200)).body.data;
}

async function getSettings(agent: Agent): Promise<PortalSettings> {
  return (await agent.get(`${base}/settings`).expect(200)).body.data;
}

function settingsBody(settings: PortalSettings, changes: object = {}) {
  return {
    slug: settings.slug,
    rsvpDeadline: null,
    rsvpMaxPax: settings.rsvpMaxPax,
    musicId: settings.musicId,
    musicEnabled: settings.musicEnabled,
    updatedAt: settings.updatedAt,
    ...changes,
  };
}

/** Moves the end date into the past: the invitation is BERAKHIR (view only). */
function endInvitation(id: string) {
  return prisma.invitation.update({ where: { id }, data: { endsAt: new Date(Date.now() - 60_000) } });
}

function smallJpeg(): Promise<Buffer> {
  return sharp({ create: { width: 40, height: 30, channels: 3, background: "#336699" } })
    .jpeg()
    .toBuffer();
}

function uploadPhoto(agent: Agent, file: Buffer) {
  return agent
    .post(`${base}/media`)
    .set("Origin", FRONTEND_ORIGIN)
    .attach("file", file, { filename: "foto.jpg", contentType: "image/jpeg" });
}

beforeEach(async () => {
  await resetDatabase();
  await syncTemplates();
  await syncCategories();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
});
afterAll(closeDatabase);

describe("GET/PUT /api/portal/:token/content", () => {
  it("shows the content without admin-only data", async () => {
    await portalInvitation(await adminAgent());
    const content = await getContent(await customerAgent());
    expect(content).toMatchObject({ categoryCode: "pernikahan", templateSlug: TEMPLATE, readOnly: false });
    expect(Object.keys(content).sort()).toEqual(
      ["categoryCode", "content", "effectiveStatus", "readOnly", "templateSlug", "updatedAt"].sort(),
    );
  });

  it("saves like the admin and marks the change as the customer's (rule 4)", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const customer = await customerAgent();
    const before = await getContent(customer);
    const content = completeContent();
    content.penutup.data.teks = "Terima kasih dari kami berdua";

    const res = await put(customer, "/content", { content, updatedAt: before.updatedAt }).expect(200);
    const saved: PortalContent = res.body.data;
    expect((saved.content.penutup!.data as { teks: string }).teks).toBe("Terima kasih dari kami berdua");
    expect(saved.updatedAt).not.toBe(before.updatedAt);

    const row = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ updatedById: null, updatedVia: "PORTAL" });
    const detail: InvitationDetail = (await admin.get(`/api/admin/invitations/${id}`).expect(200)).body.data;
    expect(detail.updatedVia).toBe("PORTAL");
  });

  it("uses the full validation of an active invitation (rule 3)", async () => {
    await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    const before = await getContent(customer);
    const content = completeContent();
    content.mempelai.data.pria.namaLengkap = "";
    const res = await put(customer, "/content", { content, updatedAt: before.updatedAt }).expect(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("refuses a stale save with a message for the customer", async () => {
    const admin = await adminAgent();
    const id = await portalInvitation(admin);
    const customer = await customerAgent();
    const before = await getContent(customer);
    await prisma.invitation.update({ where: { id }, data: { rsvpMaxPax: 3 } }); // the admin saved meanwhile
    const res = await put(customer, "/content", { content: completeContent(), updatedAt: before.updatedAt }).expect(409);
    expect(res.body.error).toEqual({ code: "EDIT_CONFLICT", message: PORTAL_EDIT_CONFLICT_MESSAGE });
  });

  it("is view only once the invitation ended (rule 2)", async () => {
    const id = await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    await endInvitation(id);
    const content = await getContent(customer);
    expect(content).toMatchObject({ effectiveStatus: "BERAKHIR", readOnly: true });
    const res = await put(customer, "/content", { content: completeContent(), updatedAt: content.updatedAt }).expect(403);
    expect(res.body.error.message).toBe(PORTAL_READ_ONLY_MESSAGE);
  });

  it("is closed for a deactivated invitation", async () => {
    const id = await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    await prisma.invitation.update({ where: { id }, data: { status: "INACTIVE" } });
    const res = await customer.get(`${base}/content`).expect(403);
    expect(res.body.error.code).toBe("PORTAL_CLOSED");
  });

  it("needs the portal session", async () => {
    await portalInvitation(await adminAgent());
    await request(createApp()).get(`${base}/content`).expect(401);
  });
});

describe("GET/PUT /api/portal/:token/settings", () => {
  it("changes RSVP and music, nothing the admin owns (rule 5)", async () => {
    const id = await portalInvitation(await adminAgent());
    const music = await prisma.music.create({ data: { title: "Lagu Satu", url: "https://contoh.test/satu.mp3" } });
    const customer = await customerAgent();
    const settings = await getSettings(customer);
    expect(settings).toMatchObject({ slug: "budi-ani", slugLocked: true, readOnly: false });

    const deadline = addDays(todayWib(), 10);
    const res = await put(
      customer,
      "/settings",
      settingsBody(settings, { rsvpDeadline: deadline, rsvpMaxPax: 4, musicId: music.id, musicEnabled: true }),
    ).expect(200);
    expect(res.body.data).toMatchObject({ rsvpMaxPax: 4, musicId: music.id, musicEnabled: true });

    const row = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(row.rsvpDeadline?.toISOString()).toBe(endOfDayWib(deadline).toISOString());
    expect(row).toMatchObject({ updatedById: null, updatedVia: "PORTAL", templateSlug: TEMPLATE });
  });

  it("keeps the slug locked after the first activation", async () => {
    await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    const res = await put(customer, "/settings", settingsBody(await getSettings(customer), { slug: "budi-ani-baru" })).expect(422);
    expect(res.body.error.details).toEqual([{ path: "slug", message: SLUG_LOCKED_MESSAGE }]);
  });

  it("may change the slug before the first activation", async () => {
    const id = await portalInvitation(await adminAgent(), { activatedAt: null });
    const customer = await customerAgent();
    const settings = await getSettings(customer);
    expect(settings.slugLocked).toBe(false);
    expect((await customer.get(`${base}/check-slug?slug=budi-ani-baru`).expect(200)).body.data.available).toBe(true);
    await put(customer, "/settings", settingsBody(settings, { slug: "budi-ani-baru" })).expect(200);
    expect((await prisma.invitation.findUniqueOrThrow({ where: { id } })).slug).toBe("budi-ani-baru");
  });

  it("refuses an RSVP deadline after the end date set by the admin", async () => {
    await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    const body = settingsBody(await getSettings(customer), { rsvpDeadline: addDays(todayWib(), 31) });
    const res = await put(customer, "/settings", body).expect(422);
    expect(res.body.error.details).toEqual([{ path: "rsvpDeadline", message: RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE }]);
  });

  it("refuses a deactivated music the invitation does not use", async () => {
    await portalInvitation(await adminAgent());
    const music = await prisma.music.create({
      data: { title: "Lama", url: "https://contoh.test/lama.mp3", isActive: false },
    });
    const customer = await customerAgent();
    const body = settingsBody(await getSettings(customer), { musicId: music.id, musicEnabled: true });
    const res = await put(customer, "/settings", body).expect(422);
    expect(res.body.error.details).toEqual([{ path: "musicId", message: MUSIC_NOT_SELECTABLE_MESSAGE }]);
  });

  it("is view only once the invitation ended", async () => {
    const id = await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    await endInvitation(id);
    const settings = await getSettings(customer);
    expect(settings.readOnly).toBe(true);
    await put(customer, "/settings", settingsBody(settings)).expect(403);
  });
});

describe("GET /api/portal/:token/music", () => {
  it("lists active music plus the invitation's own, without usage counts", async () => {
    const active = await prisma.music.create({ data: { title: "Aktif", url: "https://contoh.test/a.mp3" } });
    const saved = await prisma.music.create({
      data: { title: "Tersimpan", url: "https://contoh.test/b.mp3", isActive: false },
    });
    await prisma.music.create({ data: { title: "Lain", url: "https://contoh.test/c.mp3", isActive: false } });
    await portalInvitation(await adminAgent(), { music: { connect: { id: saved.id } } });

    const options: PortalMusicOption[] = (await (await customerAgent()).get(`${base}/music`).expect(200)).body.data;
    expect(options).toEqual([
      { id: active.id, title: "Aktif", url: "https://contoh.test/a.mp3", isActive: true },
      { id: saved.id, title: "Tersimpan", url: "https://contoh.test/b.mp3", isActive: false },
    ]);
  });
});

describe("POST /api/portal/:token/media", () => {
  it("uploads for the portal's own invitation, marked as the customer's (rule 7)", async () => {
    const id = await portalInvitation(await adminAgent());
    const res = await uploadPhoto(await customerAgent(), await smallJpeg()).expect(201);
    const media = await prisma.media.findUniqueOrThrow({ where: { id: res.body.data.id } });
    expect(media).toMatchObject({ invitationId: id, uploadedById: null, uploadedVia: "PORTAL" });
  });

  it(`stops at ${PORTAL_MEDIA_QUOTA} images per invitation, orphans included (rule 6)`, async () => {
    const id = await portalInvitation(await adminAgent());
    await prisma.media.createMany({
      data: Array.from({ length: PORTAL_MEDIA_QUOTA }, (_, index) => ({
        invitationId: id,
        path: `2026/12/kuota-${index}.webp`,
        width: 10,
        height: 10,
        sizeBytes: 100,
      })),
    });
    const res = await uploadPhoto(await customerAgent(), await smallJpeg()).expect(422);
    expect(res.body.error.details).toEqual([{ path: "file", message: PORTAL_MEDIA_QUOTA_MESSAGE }]);
  });

  it("refuses uploads once the invitation ended", async () => {
    const id = await portalInvitation(await adminAgent());
    const customer = await customerAgent();
    await endInvitation(id);
    const res = await uploadPhoto(customer, await smallJpeg()).expect(403);
    expect(res.body.error.message).toBe(PORTAL_READ_ONLY_MESSAGE);
  });
});
