import {
  MUSIC_URL_HTTPS_MESSAGE,
  musicInUseMessage,
  templates,
  type InvitationDetail,
  type MusicItem,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";
import { isMusicInUse, musicRepository } from "./music.repository";

type Agent = ReturnType<typeof request.agent>;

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

const send = {
  post: (agent: Agent, url: string, body: object) => agent.post(url).set("Origin", FRONTEND_ORIGIN).send(body),
  put: (agent: Agent, url: string, body: object) => agent.put(url).set("Origin", FRONTEND_ORIGIN).send(body),
  delete: (agent: Agent, url: string) => agent.delete(url).set("Origin", FRONTEND_ORIGIN),
};

async function createMusic(agent: Agent, title: string, url = `https://contoh.com/${title}.mp3`): Promise<MusicItem> {
  return (await send.post(agent, "/api/admin/music", { title, url }).expect(201)).body.data;
}

function updateMusic(agent: Agent, music: MusicItem, changes: Partial<Pick<MusicItem, "title" | "url" | "isActive">>) {
  return send.put(agent, `/api/admin/music/${music.id}`, {
    title: music.title,
    url: music.url,
    isActive: music.isActive,
    ...changes,
  });
}

async function listMusic(agent: Agent, query = ""): Promise<MusicItem[]> {
  return (await agent.get(`/api/admin/music${query}`).expect(200)).body.data;
}

/** A draft invitation with an active template, ready for settings saves. */
async function createInvitation(agent: Agent, slug = "budi-ani"): Promise<InvitationDetail> {
  await syncTemplates();
  await prisma.template.update({ where: { slug: templates[0]!.slug }, data: { price: 150_000, isActive: true } });
  const res = await send
    .post(agent, "/api/admin/invitations", { categoryCode: "pernikahan", templateSlug: templates[0]!.slug, slug })
    .expect(201);
  return res.body.data;
}

function saveMusicSettings(agent: Agent, invitation: InvitationDetail, music: { musicId: string | null; musicEnabled: boolean }) {
  return send.put(agent, `/api/admin/invitations/${invitation.id}/settings`, {
    templateSlug: invitation.templateSlug,
    slug: invitation.slug,
    endsAt: null,
    rsvpDeadline: null,
    rsvpMaxPax: invitation.rsvpMaxPax,
    customerName: invitation.customerName,
    customerPhone: invitation.customerPhone,
    updatedAt: invitation.updatedAt,
    ...music,
  });
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe("music endpoints", () => {
  it("are admin-only", async () => {
    await request(createApp()).get("/api/admin/music").expect(401);
  });
});

describe("POST /api/admin/music", () => {
  it("creates an active music with a trimmed title and URL", async () => {
    const agent = await loggedInAgent();

    const res = await send
      .post(agent, "/api/admin/music", { title: "  Canon in D ", url: " https://contoh.com/canon.mp3 " })
      .expect(201);

    expect(res.body.data).toMatchObject({
      title: "Canon in D",
      url: "https://contoh.com/canon.mp3",
      isActive: true,
      usedCount: 0,
    });
  });

  it("refuses a URL without https:// (acceptance criterion 2)", async () => {
    const agent = await loggedInAgent();

    const res = await send.post(agent, "/api/admin/music", { title: "Lagu", url: "http://contoh.com/a.mp3" }).expect(422);

    expect(res.body.error.details).toEqual([{ path: "url", message: MUSIC_URL_HTTPS_MESSAGE }]);
    expect(await prisma.music.count()).toBe(0);
  });

  it("accepts a URL without .mp3 (rule 1)", async () => {
    const agent = await loggedInAgent();
    await send.post(agent, "/api/admin/music", { title: "Lagu", url: "https://files.contoh.com/get?id=7" }).expect(201);
  });
});

describe("GET /api/admin/music", () => {
  it("lists every music by title with the number of invitations using it, and filters by status", async () => {
    await syncCategories();
    const agent = await loggedInAgent();
    const canon = await createMusic(agent, "Canon");
    const air = await createMusic(agent, "Air");
    await updateMusic(agent, air, { isActive: false }).expect(200);
    const invitation = await createInvitation(agent);
    await saveMusicSettings(agent, invitation, { musicId: canon.id, musicEnabled: false }).expect(200);
    // The demo counts too (rule 9).
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await prisma.invitation.update({ where: { id: demo.id }, data: { musicId: canon.id } });

    const all = await listMusic(agent);
    expect(all.map((music) => [music.title, music.isActive, music.usedCount])).toEqual([
      ["Air", false, 0],
      ["Canon", true, 2],
    ]);
    expect((await listMusic(agent, "?active=true")).map((music) => music.title)).toEqual(["Canon"]);
    expect((await listMusic(agent, "?active=false")).map((music) => music.title)).toEqual(["Air"]);
    await agent.get("/api/admin/music?active=ya").expect(422);
  });
});

describe("PUT /api/admin/music/:id", () => {
  it("changes title, URL and status, and reports the usage count", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");
    const invitation = await createInvitation(agent);
    await saveMusicSettings(agent, invitation, { musicId: music.id, musicEnabled: true }).expect(200);

    const res = await updateMusic(agent, music, {
      title: "Canon in D",
      url: "https://contoh.com/canon-baru.mp3",
      isActive: false,
    }).expect(200);

    expect(res.body.data).toMatchObject({
      title: "Canon in D",
      url: "https://contoh.com/canon-baru.mp3",
      isActive: false,
      usedCount: 1,
    });
  });

  it("needs the whole record and answers 404 for an unknown or malformed id", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");

    await send.put(agent, `/api/admin/music/${music.id}`, { title: "Canon" }).expect(422);
    await updateMusic(agent, { ...music, id: "019b0000-0000-7000-8000-000000000000" }, {}).expect(404);
    await updateMusic(agent, { ...music, id: "bukan-uuid" }, {}).expect(404);
  });
});

describe("DELETE /api/admin/music/:id", () => {
  it("deletes a music that no invitation uses (rule 4)", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");

    await send.delete(agent, `/api/admin/music/${music.id}`).expect(204);

    expect(await prisma.music.count()).toBe(0);
    await send.delete(agent, `/api/admin/music/${music.id}`).expect(404);
  });

  it("refuses a music in use, also when its switch is off, but allows deactivating it (rule 3)", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");
    const invitation = await createInvitation(agent);
    await saveMusicSettings(agent, invitation, { musicId: music.id, musicEnabled: false }).expect(200);

    const res = await send.delete(agent, `/api/admin/music/${music.id}`).expect(409);

    expect(res.body.error).toMatchObject({ code: "CONFLICT", message: musicInUseMessage(1) });
    await updateMusic(agent, music, { isActive: false }).expect(200);
    expect(await prisma.music.count()).toBe(1);
  });

  it("is refused by the database when an invitation picked the music after the check (§6)", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");
    const invitation = await createInvitation(agent);
    await saveMusicSettings(agent, invitation, { musicId: music.id, musicEnabled: true }).expect(200);

    const error = await musicRepository.delete(music.id).catch((caught: unknown) => caught);

    expect(isMusicInUse(error)).toBe(true);
  });
});

describe("music in the invitation settings (rule 11)", () => {
  it("saves an active music and the switch", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");
    const invitation = await createInvitation(agent);

    const res = await saveMusicSettings(agent, invitation, { musicId: music.id, musicEnabled: true }).expect(200);

    expect(res.body.data).toMatchObject({ musicId: music.id, musicEnabled: true });
  });

  it("refuses an unknown or inactive music, and the switch without a music", async () => {
    const agent = await loggedInAgent();
    const inactive = await createMusic(agent, "Air");
    await updateMusic(agent, inactive, { isActive: false }).expect(200);
    const invitation = await createInvitation(agent);

    const unknown = await saveMusicSettings(agent, invitation, {
      musicId: "019b0000-0000-7000-8000-000000000000",
      musicEnabled: true,
    }).expect(422);
    expect(unknown.body.error.details).toEqual([{ path: "musicId", message: "Musik ini tidak bisa dipilih" }]);
    await saveMusicSettings(agent, invitation, { musicId: inactive.id, musicEnabled: true }).expect(422);
    const noMusic = await saveMusicSettings(agent, invitation, { musicId: null, musicEnabled: true }).expect(422);
    expect(noMusic.body.error.details).toEqual([{ path: "musicEnabled", message: "Pilih musik terlebih dahulu" }]);
  });

  it("keeps a music that was deactivated after it was chosen, and can switch it off", async () => {
    const agent = await loggedInAgent();
    const music = await createMusic(agent, "Canon");
    const invitation = await createInvitation(agent);
    const chosen = (await saveMusicSettings(agent, invitation, { musicId: music.id, musicEnabled: true }).expect(200))
      .body.data;
    await updateMusic(agent, music, { isActive: false }).expect(200);

    const res = await saveMusicSettings(agent, chosen, { musicId: music.id, musicEnabled: false }).expect(200);

    expect(res.body.data).toMatchObject({ musicId: music.id, musicEnabled: false });
  });
});
