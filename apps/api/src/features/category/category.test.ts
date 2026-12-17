import { categories, defineCategory, defineSection, getTemplatesOfCategory, pernikahan } from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { categoryService } from "./category.service";
import { syncCategories } from "./category.sync";

const NEW_MESSAGE = "Halo {nama_tamu}, silakan buka {link_undangan}";

async function loggedInAgent() {
  await createTestAdmin();
  const agent = request.agent(createApp());
  await agent
    .post("/api/auth/login")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    .expect(200);
  return agent;
}

/** A throwaway category that exists only in this test (acceptance criterion §11, last item). */
const dummyCategory = defineCategory({
  code: "dummy-uji",
  label: "Dummy Uji",
  sections: [
    defineSection({
      key: "cover",
      label: "Cover",
      required: true,
      defaultEnabled: true,
      build: () => z.object({ judul: z.string().max(50) }),
      defaultData: { judul: "" },
    }),
  ],
  ogTitlePrefix: "Demo of",
  styles: [{ code: "uji", label: "Uji" }],
  defaultWaMessage: "Halo {nama_tamu}, {link_undangan}",
  demoContent: { cover: { enabled: true, data: { judul: "Demo" } } },
  getTitle: (content) => content.cover.data.judul,
  getEventDate: () => null,
  getOgDescription: () => "",
  getOgImage: () => null,
});

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe("syncCategories", () => {
  it("creates a category_settings row with the default message from code", async () => {
    const result = await syncCategories();

    expect(result.created).toEqual(categories.map((category) => category.code));
    const row = await prisma.categorySetting.findUniqueOrThrow({ where: { categoryCode: "pernikahan" } });
    expect(row.defaultWaMessage).toBe(pernikahan.defaultWaMessage);
    expect(row.updatedById).toBeNull();
  });

  it("is idempotent and never overwrites a message edited by an admin", async () => {
    await syncCategories();
    await prisma.categorySetting.update({ where: { categoryCode: "pernikahan" }, data: { defaultWaMessage: NEW_MESSAGE } });

    const second = await syncCategories();

    expect(second.created).toEqual([]);
    expect(await prisma.categorySetting.count()).toBe(categories.length);
    const row = await prisma.categorySetting.findUniqueOrThrow({ where: { categoryCode: "pernikahan" } });
    expect(row.defaultWaMessage).toBe(NEW_MESSAGE);
  });

  it("creates settings for a newly added category", async () => {
    await syncCategories();
    const result = await syncCategories([...categories, dummyCategory]);

    expect(result.created).toEqual(["dummy-uji"]);
    const row = await prisma.categorySetting.findUniqueOrThrow({ where: { categoryCode: "dummy-uji" } });
    expect(row.defaultWaMessage).toBe(dummyCategory.defaultWaMessage);
  });

  it("creates the demo invitation of each category once", async () => {
    expect((await syncCategories()).demoCreated).toEqual(["pernikahan"]);
    expect((await syncCategories()).demoCreated).toEqual([]);
    expect(await prisma.invitation.count({ where: { isDemo: true, categoryCode: "pernikahan" } })).toBe(1);
  });

  it("keeps rows of categories that were removed from code and reports them", async () => {
    await syncCategories([...categories, dummyCategory]);
    const result = await syncCategories();

    expect(result.unknown).toEqual(["dummy-uji"]);
    expect(await prisma.categorySetting.count()).toBe(categories.length + 1);
  });
});

describe("GET /api/admin/categories", () => {
  it("requires a logged-in admin", async () => {
    const res = await request(createApp()).get("/api/admin/categories").expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("lists Pernikahan with its 13 sections", async () => {
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/categories").expect(200);

    expect(res.body.data).toEqual([
      { code: "pernikahan", label: "Pernikahan", sectionCount: 13, templateCount: getTemplatesOfCategory("pernikahan").length, demoInvitationId: null },
    ]);
  });
});

describe("GET /api/admin/categories (after the sync)", () => {
  it("links the demo invitation of each category", async () => {
    await syncCategories();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true, categoryCode: "pernikahan" } });
    const agent = await loggedInAgent();

    const res = await agent.get("/api/admin/categories").expect(200);
    expect(res.body.data[0].demoInvitationId).toBe(demo.id);
  });
});

describe("GET /api/admin/categories/:code", () => {
  it("returns the sections and the default message", async () => {
    await syncCategories();
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/categories/pernikahan").expect(200);

    const { sections, defaultWaMessage, defaultWaMessageEdit } = res.body.data;
    expect(sections).toHaveLength(13);
    expect(sections[0]).toEqual({
      key: "cover",
      label: "Cover",
      description: expect.any(String),
      required: true,
      defaultEnabled: true,
    });
    const required = sections.filter((section: { required: boolean }) => section.required);
    expect(required.map((section: { key: string }) => section.key)).toEqual(["cover", "mempelai"]);
    expect(defaultWaMessage).toBe(pernikahan.defaultWaMessage);
    expect(defaultWaMessageEdit).toBeNull();
  });

  it("falls back to the message in code when the settings row does not exist yet", async () => {
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/categories/pernikahan").expect(200);
    expect(res.body.data.defaultWaMessage).toBe(pernikahan.defaultWaMessage);
  });

  it("returns 404 for an unknown category", async () => {
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/categories/khitanan").expect(404);
    expect(res.body.error).toEqual({ code: "NOT_FOUND", message: "Kategori tidak ditemukan" });
  });
});

describe("PUT /api/admin/categories/:code/wa-message", () => {
  it("saves the message (trimmed) and records who changed it", async () => {
    await syncCategories();
    const agent = await loggedInAgent();

    const res = await agent
      .put("/api/admin/categories/pernikahan/wa-message")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ defaultWaMessage: `  ${NEW_MESSAGE}\n` })
      .expect(200);

    expect(res.body.data.defaultWaMessage).toBe(NEW_MESSAGE);
    expect(res.body.data.defaultWaMessageEdit).toEqual({ at: expect.any(String), byName: TEST_ADMIN.name });
    expect(await categoryService.getDefaultWaMessage("pernikahan")).toBe(NEW_MESSAGE);

    const again = await agent.get("/api/admin/categories/pernikahan").expect(200);
    expect(again.body.data.defaultWaMessage).toBe(NEW_MESSAGE);
  });

  it.each([
    ["empty", "   ", "Pesan wajib diisi"],
    ["without {link_undangan}", "Halo {nama_tamu}", "Pesan wajib mengandung {link_undangan}"],
    ["longer than 1000 characters", `{link_undangan}${"x".repeat(1000)}`, "Pesan maksimal 1000 karakter"],
  ])("rejects a message that is %s", async (_case, defaultWaMessage, message) => {
    await syncCategories();
    const agent = await loggedInAgent();

    const res = await agent
      .put("/api/admin/categories/pernikahan/wa-message")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ defaultWaMessage })
      .expect(422);

    expect(res.body.error.details).toEqual([{ path: "defaultWaMessage", message }]);
    const row = await prisma.categorySetting.findUniqueOrThrow({ where: { categoryCode: "pernikahan" } });
    expect(row.defaultWaMessage).toBe(pernikahan.defaultWaMessage);
  });

  it("returns 404 for an unknown category and creates nothing", async () => {
    const agent = await loggedInAgent();
    await agent
      .put("/api/admin/categories/khitanan/wa-message")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ defaultWaMessage: NEW_MESSAGE })
      .expect(404);
    expect(await prisma.categorySetting.count()).toBe(0);
  });

  it("requires a logged-in admin", async () => {
    await request(createApp())
      .put("/api/admin/categories/pernikahan/wa-message")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ defaultWaMessage: NEW_MESSAGE })
      .expect(401);
  });
});

describe("/api/admin", () => {
  it("returns a JSON 404 for an unknown admin endpoint when logged in", async () => {
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/tidak-ada").expect(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
