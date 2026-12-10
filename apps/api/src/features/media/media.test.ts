import { existsSync } from "node:fs";
import { mkdir, readdir, rm, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  MEDIA_FILE_TOO_LARGE_MESSAGE,
  MEDIA_MAX_FILE_BYTES,
  MEDIA_NOT_FOUND_MESSAGE,
  MEDIA_RATE_LIMITED_MESSAGE,
  MEDIA_RESOLUTION_TOO_LARGE_MESSAGE,
  MEDIA_UNSUPPORTED_TYPE_MESSAGE,
  MEDIA_UPLOADS_PER_MINUTE,
  templates,
  type InvitationDetail,
  type MediaUpload,
} from "@come/shared";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { config } from "../../shared/lib/config";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";
import { cleanupOrphanMedia } from "./media.cleanup";

type Agent = ReturnType<typeof request.agent>;

// libvips keeps files it read open in its cache; on Windows an open file cannot be
// deleted, so emptying the upload folder between tests failed with EBUSY.
sharp.cache(false);

const HOUR_MS = 60 * 60 * 1000;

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
    .send({ categoryCode: "pernikahan", templateSlug: "elegan-01", slug })
    .expect(201);
  return res.body.data;
}

function upload(
  agent: Agent,
  invitationId: string,
  file: Buffer,
  options: { og?: boolean; filename?: string; contentType?: string } = {},
) {
  const req = agent.post("/api/admin/media").set("Origin", FRONTEND_ORIGIN).field("invitationId", invitationId);
  if (options.og !== undefined) req.field("og", String(options.og));
  return req.attach("file", file, {
    filename: options.filename ?? "foto.jpg",
    contentType: options.contentType ?? "image/jpeg",
  });
}

async function uploaded(agent: Agent, invitationId: string, file?: Buffer, og = false): Promise<MediaUpload> {
  const res = await upload(agent, invitationId, file ?? (await smallJpeg()), { og }).expect(201);
  return res.body.data;
}

/** Absolute path of an uploaded file, from its public url. */
function fileOf(url: string): string {
  return path.join(config.uploadDir, url.replace(/^\/uploads\//, ""));
}

function smallJpeg(): Promise<Buffer> {
  return sharp({ create: { width: 40, height: 30, channels: 3, background: "#336699" } })
    .jpeg()
    .toBuffer();
}

/** A 4000×3000 camera photo taken "sideways" (EXIF orientation 6), with camera data in EXIF. */
function cameraPhoto(): Promise<Buffer> {
  return sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#c08040" } })
    .withExif({ IFD0: { Make: "UjiKamera", Model: "Uji 1" } })
    .withMetadata({ orientation: 6 })
    .jpeg({ quality: 90 })
    .toBuffer();
}

function saveContent(agent: Agent, invitation: InvitationDetail, content: unknown) {
  return agent
    .put(`/api/admin/invitations/${invitation.id}/content`)
    .set("Origin", FRONTEND_ORIGIN)
    .send({ content, updatedAt: invitation.updatedAt });
}

beforeEach(async () => {
  await resetDatabase();
  await rm(config.uploadDir, { recursive: true, force: true });
  await mkdir(config.uploadDir, { recursive: true });
  await syncCategories();
  await syncTemplates(templates);
  await prisma.template.update({ where: { slug: "elegan-01" }, data: { price: 150_000, isActive: true } });
});

afterAll(async () => {
  await closeDatabase();
});

describe("POST /api/admin/media", () => {
  it("requires a logged-in admin", async () => {
    await request(createApp())
      .post("/api/admin/media")
      .set("Origin", FRONTEND_ORIGIN)
      .attach("file", await smallJpeg(), "foto.jpg")
      .expect(401);
  });

  it("stores a camera photo as an upright WebP of at most 1600 px without EXIF", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const original = await cameraPhoto();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const res = await upload(agent, invitation.id, original).expect(201);
    const media: MediaUpload = res.body.data;

    expect(media.url).toMatch(/^\/uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp$/);
    expect(media.ogUrl).toBeNull();
    // Orientation 6 = rotated a quarter turn: the stored photo is portrait.
    expect([media.width, media.height]).toEqual([1200, 1600]);

    const stored = await sharp(fileOf(media.url)).metadata();
    expect(stored).toMatchObject({ format: "webp", width: 1200, height: 1600 });
    expect(stored.exif).toBeUndefined();
    expect(stored.orientation).toBeUndefined();

    const row = await prisma.media.findUniqueOrThrow({ where: { id: media.id } });
    expect(row).toMatchObject({ invitationId: invitation.id, ogPath: null, width: 1200, height: 1600 });
    expect(row.sizeBytes).toBeGreaterThan(0);
  });

  it("never enlarges a small image", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const media = await uploaded(agent, invitation.id);
    expect([media.width, media.height]).toEqual([40, 30]);
  });

  it("creates the 1200×630 JPEG link preview only when asked (cover photo), with a white background", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const transparent = await sharp({
      create: { width: 900, height: 900, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .png()
      .toBuffer();

    const media = await uploaded(agent, invitation.id, transparent, true);
    expect(media.ogUrl).toMatch(/-og\.jpg$/);
    const og = await sharp(fileOf(media.ogUrl!)).metadata();
    expect(og).toMatchObject({ format: "jpeg", width: 1200, height: 630, hasAlpha: false });
    expect((await sharp(fileOf(media.url)).metadata()).hasAlpha).toBe(true); // WebP stays transparent

    const { data: pixel } = await sharp(fileOf(media.ogUrl!)).extract({ left: 600, top: 300, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    expect([...pixel].every((value) => value > 245)).toBe(true);
  });

  it("serves the stored files with a long cache and hides unknown or unfinished files", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const media = await uploaded(agent, invitation.id);

    const res = await request(createApp()).get(media.url).expect(200);
    expect(res.headers["content-type"]).toBe("image/webp");
    expect(res.headers["cache-control"]).toBe("public, max-age=31536000, immutable");

    const folder = path.dirname(fileOf(media.url));
    await writeFile(path.join(folder, ".unfinished.webp.tmp"), "x");
    await request(createApp()).get(`${path.posix.dirname(media.url)}/.unfinished.webp.tmp`).expect(404);
    await request(createApp()).get("/uploads/2026/12/tidak-ada.webp").expect(404);
  });

  it("rejects a file over 5 MB", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const res = await upload(agent, invitation.id, Buffer.alloc(MEDIA_MAX_FILE_BYTES + 1)).expect(413);
    expect(res.body.error).toEqual({ code: "PAYLOAD_TOO_LARGE", message: MEDIA_FILE_TOO_LARGE_MESSAGE });
  });

  it("checks the real file type, not the name: a renamed text file or a GIF is refused", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const fake = await upload(agent, invitation.id, Buffer.from("bukan gambar sama sekali")).expect(415);
    expect(fake.body.error).toEqual({ code: "UNSUPPORTED_MEDIA_TYPE", message: MEDIA_UNSUPPORTED_TYPE_MESSAGE });

    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).gif().toBuffer();
    await upload(agent, invitation.id, gif, { filename: "foto.jpg" }).expect(415);
    expect(await prisma.media.count()).toBe(0);
  });

  it("refuses an image above 50 megapixels before decoding it", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const huge = await sharp({ create: { width: 10_000, height: 5_001, channels: 3, background: "#fff" } })
      .png({ compressionLevel: 1 })
      .toBuffer();
    expect(huge.length).toBeLessThan(MEDIA_MAX_FILE_BYTES);
    const res = await upload(agent, invitation.id, huge, { filename: "besar.png", contentType: "image/png" }).expect(422);
    expect(res.body.error.details).toEqual([{ path: "file", message: MEDIA_RESOLUTION_TOO_LARGE_MESSAGE }]);
  });

  it("validates the form fields and the invitation", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);

    const noFile = await agent
      .post("/api/admin/media")
      .set("Origin", FRONTEND_ORIGIN)
      .field("invitationId", invitation.id)
      .expect(422);
    expect(noFile.body.error.details[0].path).toBe("file");

    const badId = await upload(agent, "bukan-uuid", await smallJpeg()).expect(422);
    expect(badId.body.error.details[0].path).toBe("invitationId");

    await upload(agent, "00000000-0000-4000-8000-000000000000", await smallJpeg()).expect(404);
    expect(await prisma.media.count()).toBe(0);
    expect(await readdir(config.uploadDir)).toEqual([]);
  });

  it("accepts uploads for the demo invitation of a category", async () => {
    const agent = await loggedInAgent();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    await uploaded(agent, demo.id);
  });

  it("allows 60 uploads per minute per admin", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const file = await smallJpeg();
    for (let i = 0; i < MEDIA_UPLOADS_PER_MINUTE; i++) await upload(agent, invitation.id, file).expect(201);
    const res = await upload(agent, invitation.id, file).expect(429);
    expect(res.body.error.message).toBe(MEDIA_RATE_LIMITED_MESSAGE);
  });
});

describe("images in content", () => {
  it("accepts the invitation's own media and stores the url from the database", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const cover = await uploaded(agent, invitation.id);
    const photo = await uploaded(agent, invitation.id);

    const content = structuredClone(invitation.content) as Record<string, any>;
    content["cover"].data.foto = { mediaId: cover.id, url: "/uploads/salah.webp" };
    content["galeri"].data.foto = [{ mediaId: photo.id, url: photo.url }];
    const res = await saveContent(agent, invitation, content).expect(200);

    expect(res.body.data.content.cover.data.foto).toEqual({ mediaId: cover.id, url: cover.url });
    expect(res.body.data.content.galeri.data.foto).toEqual([{ mediaId: photo.id, url: photo.url }]);
  });

  it("refuses media of another invitation or media that no longer exists, per field", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const other = await createInvitation(agent, "andi-sari");
    const foreign = await uploaded(agent, other.id);

    const content = structuredClone(invitation.content) as Record<string, any>;
    content["cover"].data.foto = { mediaId: foreign.id, url: foreign.url };
    content["galeri"].data.foto = [{ mediaId: "00000000-0000-4000-8000-000000000001", url: "/uploads/x.webp" }];
    const res = await saveContent(agent, invitation, content).expect(422);

    expect(res.body.error.details).toEqual([
      { path: "cover.foto", section: "cover", message: MEDIA_NOT_FOUND_MESSAGE },
      { path: "galeri.foto.0", section: "galeri", message: MEDIA_NOT_FOUND_MESSAGE },
    ]);
  });
});

describe("deleting an invitation", () => {
  it("deletes its media rows and files, and leaves other invitations' files alone", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const other = await createInvitation(agent, "andi-sari");
    const own = await uploaded(agent, invitation.id, undefined, true);
    const kept = await uploaded(agent, other.id);

    await agent
      .delete(`/api/admin/invitations/${invitation.id}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ confirmSlug: "budi-ani" })
      .expect(204);

    expect(existsSync(fileOf(own.url))).toBe(false);
    expect(existsSync(fileOf(own.ogUrl!))).toBe(false);
    expect(await prisma.media.findMany({ select: { id: true } })).toEqual([{ id: kept.id }]);
    expect(existsSync(fileOf(kept.url))).toBe(true);
  });
});

describe("orphan cleanup", () => {
  async function makeOld(mediaId: string, hours: number) {
    await prisma.media.update({ where: { id: mediaId }, data: { createdAt: new Date(Date.now() - hours * HOUR_MS) } });
  }

  it("removes media older than 24 hours that no content uses, with their files", async () => {
    const agent = await loggedInAgent();
    const invitation = await createInvitation(agent);
    const used = await uploaded(agent, invitation.id);
    const oldOrphan = await uploaded(agent, invitation.id, undefined, true);
    const youngOrphan = await uploaded(agent, invitation.id);

    const content = structuredClone(invitation.content) as Record<string, any>;
    content["galeri"].enabled = false; // still in use: a disabled section keeps its data
    content["galeri"].data.foto = [{ mediaId: used.id, url: used.url }];
    await saveContent(agent, invitation, content).expect(200);
    await makeOld(used.id, 48);
    await makeOld(oldOrphan.id, 25);
    await makeOld(youngOrphan.id, 23);

    const result = await cleanupOrphanMedia();

    expect(result).toEqual({ deletedMedia: 1, deletedFiles: 2, failedFiles: [] });
    const left = (await prisma.media.findMany({ select: { id: true } })).map((row) => row.id).sort();
    expect(left).toEqual([used.id, youngOrphan.id].sort());
    expect(existsSync(fileOf(oldOrphan.url))).toBe(false);
    expect(existsSync(fileOf(oldOrphan.ogUrl!))).toBe(false);
    expect(existsSync(fileOf(used.url))).toBe(true);
  });

  it("removes files older than 24 hours that have no media row", async () => {
    const folder = path.join(config.uploadDir, "2026", "01");
    await mkdir(folder, { recursive: true });
    const oldStray = path.join(folder, "lama.webp");
    const oldTemp = path.join(folder, ".lama.webp.abcd.tmp");
    const youngStray = path.join(folder, "baru.webp");
    for (const file of [oldStray, oldTemp, youngStray]) await writeFile(file, "x");
    const old = new Date(Date.now() - 25 * HOUR_MS);
    await utimes(oldStray, old, old);
    await utimes(oldTemp, old, old);

    const result = await cleanupOrphanMedia();

    expect(result).toEqual({ deletedMedia: 0, deletedFiles: 2, failedFiles: [] });
    expect(existsSync(oldStray)).toBe(false);
    expect(existsSync(oldTemp)).toBe(false);
    expect(existsSync(youngStray)).toBe(true);
  });
});
