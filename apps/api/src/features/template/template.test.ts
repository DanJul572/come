import {
  ACTIVATE_UNAVAILABLE_MESSAGE,
  ACTIVATE_WITHOUT_PRICE_MESSAGE,
  FEATURED_LIMIT_MESSAGE,
  FEATURE_UNAVAILABLE_MESSAGE,
  ZERO_PRICE_WHILE_ACTIVE_MESSAGE,
  templates,
  type TemplateMeta,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncTemplates } from "./template.sync";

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

/** A throwaway template that exists only in this test (acceptance criterion §10, first item). */
const dummyTemplate = {
  ...templates[0]!,
  slug: "dummy-uji",
  name: "Dummy Uji",
} satisfies TemplateMeta;

/** Slugs of the templates in code, in registry order (the order of the admin list). */
const codeSlugs = templates.map((template) => template.slug);

function setTemplate(
  slug: string,
  data: { price?: number; isActive?: boolean; isAvailable?: boolean; isFeatured?: boolean },
) {
  return prisma.template.update({ where: { slug }, data });
}

function putTemplate(agent: Awaited<ReturnType<typeof loggedInAgent>>, slug: string, body: unknown) {
  return agent.put(`/api/admin/templates/${slug}`).set("Origin", FRONTEND_ORIGIN).send(body as object);
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe("syncTemplates", () => {
  it("creates every template in code with price 0, inactive and available", async () => {
    const result = await syncTemplates();

    expect(result.created).toEqual(templates.map((template) => template.slug));
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "elegan-01" } });
    expect(row).toMatchObject({
      categoryCode: "pernikahan",
      name: "Gading Kencana",
      price: 0,
      isActive: false,
      isAvailable: true,
    });
  });

  it("is idempotent and never overwrites price or active status", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });

    const second = await syncTemplates();

    expect(second).toEqual({ created: [], restored: [], removed: [], categoryMismatch: [] });
    expect(await prisma.template.count()).toBe(templates.length);
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "elegan-01" } });
    expect(row).toMatchObject({ price: 150_000, isActive: true });
  });

  it("adds a new template from code as inactive with price 0", async () => {
    await syncTemplates();
    const result = await syncTemplates([...templates, dummyTemplate]);

    expect(result.created).toEqual(["dummy-uji"]);
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "dummy-uji" } });
    expect(row).toMatchObject({ price: 0, isActive: false, isAvailable: true });
  });

  it("marks a template removed from code as unavailable and inactive, and keeps the row", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await setTemplate("dummy-uji", { price: 100_000, isActive: true });

    const result = await syncTemplates();

    expect(result.removed).toEqual(["dummy-uji"]);
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "dummy-uji" } });
    expect(row).toMatchObject({ price: 100_000, isActive: false, isAvailable: false });
    // Reported once: the next run does not touch it again.
    expect((await syncTemplates()).removed).toEqual([]);
  });

  it("makes a template that comes back to code available again, still inactive", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await syncTemplates();

    const result = await syncTemplates([...templates, dummyTemplate]);

    expect(result.restored).toEqual(["dummy-uji"]);
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "dummy-uji" } });
    expect(row).toMatchObject({ isActive: false, isAvailable: true });
  });

  it("takes the name from code but keeps the category of the database", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    const renamed = { ...dummyTemplate, name: "Dummy Baru", categoryCode: "khitanan" } as unknown as TemplateMeta;

    const result = await syncTemplates([...templates, renamed]);

    expect(result.categoryMismatch).toEqual(["dummy-uji"]);
    const row = await prisma.template.findUniqueOrThrow({ where: { slug: "dummy-uji" } });
    expect(row).toMatchObject({ name: "Dummy Baru", categoryCode: "pernikahan" });
  });
});

describe("database constraints", () => {
  it("rejects an active template with price 0 even when written directly", async () => {
    await syncTemplates();
    await expect(setTemplate("elegan-01", { isActive: true })).rejects.toThrow();
  });

  it("rejects an active template that is unavailable", async () => {
    await syncTemplates();
    await expect(setTemplate("elegan-01", { price: 1000, isActive: true, isAvailable: false })).rejects.toThrow();
  });
});

describe("GET /api/admin/templates", () => {
  it("requires a logged-in admin", async () => {
    const res = await request(createApp()).get("/api/admin/templates").expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("lists the templates with category, price, status, demo link and thumbnail", async () => {
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await agent.get("/api/admin/templates").expect(200);

    // Every template in code, in registry order; the first one checked field by field.
    expect(res.body.data.map((row: { slug: string }) => row.slug)).toEqual(codeSlugs);
    expect(res.body.data[0]).toEqual({
      slug: "elegan-01",
      name: "Gading Kencana",
      categoryCode: "pernikahan",
      categoryLabel: "Pernikahan",
      styles: [
        { code: "elegan", label: "Elegan" },
        { code: "floral", label: "Floral & Alam" },
      ],
      price: 0,
      isActive: false,
      isAvailable: true,
      isFeatured: false,
      usedCount: 0,
      demoUrl: "http://localhost:3000/demo/elegan-01",
      thumbnailUrl: "/templates/elegan-01/thumbnail.jpg",
    });
  });

  it("lists templates removed from code last, without a thumbnail", async () => {
    await syncTemplates([dummyTemplate, ...templates]);
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await agent.get("/api/admin/templates").expect(200);

    expect(res.body.data.map((row: { slug: string }) => row.slug)).toEqual([...codeSlugs, "dummy-uji"]);
    expect(res.body.data[codeSlugs.length]).toMatchObject({ isAvailable: false, isActive: false, thumbnailUrl: null });
  });

  it("filters by category and active status", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await setTemplate("elegan-01", { price: 150_000, isActive: true });
    const agent = await loggedInAgent();

    const slugs = async (query: string) =>
      (await agent.get(`/api/admin/templates${query}`).expect(200)).body.data.map((row: { slug: string }) => row.slug);

    expect(await slugs("?active=true")).toEqual(["elegan-01"]);
    expect(await slugs("?active=false")).toEqual([...codeSlugs.filter((slug) => slug !== "elegan-01"), "dummy-uji"]);
    expect(await slugs("?category=pernikahan&active=true")).toEqual(["elegan-01"]);
    expect(await slugs("?category=khitanan")).toEqual([]);
  });

  it("rejects an invalid active filter", async () => {
    const agent = await loggedInAgent();
    const res = await agent.get("/api/admin/templates?active=ya").expect(422);
    expect(res.body.error.details).toEqual([{ path: "active", message: "active harus true atau false" }]);
  });
});

describe("PUT /api/admin/templates/:slug", () => {
  it("requires a logged-in admin", async () => {
    await request(createApp())
      .put("/api/admin/templates/elegan-01")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ price: 150_000 })
      .expect(401);
  });

  it("changes the price, then activates the template", async () => {
    await syncTemplates();
    const agent = await loggedInAgent();

    const priced = await putTemplate(agent, "elegan-01", { price: 150_000 }).expect(200);
    expect(priced.body.data).toMatchObject({ slug: "elegan-01", price: 150_000, isActive: false });

    const activated = await putTemplate(agent, "elegan-01", { isActive: true }).expect(200);
    expect(activated.body.data).toMatchObject({ price: 150_000, isActive: true });
  });

  it("sets price and active status in one request", async () => {
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "elegan-01", { price: 99_000, isActive: true }).expect(200);
    expect(res.body.data).toMatchObject({ price: 99_000, isActive: true });
  });

  it("refuses to activate a template whose price is still 0", async () => {
    await syncTemplates();
    const agent = await loggedInAgent();

    for (const body of [{ isActive: true }, { isActive: true, price: 0 }]) {
      const res = await putTemplate(agent, "elegan-01", body).expect(422);
      expect(res.body.error.details).toEqual([{ path: "isActive", message: ACTIVATE_WITHOUT_PRICE_MESSAGE }]);
    }
    expect((await prisma.template.findUniqueOrThrow({ where: { slug: "elegan-01" } })).isActive).toBe(false);
  });

  it("refuses to set the price of an active template to 0", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "elegan-01", { price: 0 }).expect(422);

    expect(res.body.error.details).toEqual([{ path: "price", message: ZERO_PRICE_WHILE_ACTIVE_MESSAGE }]);
  });

  it("allows price 0 together with deactivation", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "elegan-01", { price: 0, isActive: false }).expect(200);
    expect(res.body.data).toMatchObject({ price: 0, isActive: false });
  });

  it("refuses to activate a template removed from code", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await setTemplate("dummy-uji", { price: 100_000 });
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "dummy-uji", { isActive: true }).expect(409);
    expect(res.body.error).toEqual({ code: "CONFLICT", message: ACTIVATE_UNAVAILABLE_MESSAGE });
  });

  it.each([
    ["an empty body", {}, [{ path: "", message: "Isi harga, status aktif, atau status unggulan" }]],
    ["a negative price", { price: -1 }, [{ path: "price", message: "Harga tidak boleh negatif" }]],
    ["a decimal price", { price: 1000.5 }, [{ path: "price", message: "Harga harus bilangan bulat" }]],
    ["a price as text", { price: "150000" }, [{ path: "price", message: "Harga harus berupa angka" }]],
    ["a price that is too high", { price: 100_000_001 }, [{ path: "price", message: "Harga maksimal Rp100.000.000" }]],
    ["isActive as text", { isActive: "true" }, [{ path: "isActive", message: "Status aktif harus true atau false" }]],
    [
      "isFeatured as text",
      { isFeatured: "true" },
      [{ path: "isFeatured", message: "Status unggulan harus true atau false" }],
    ],
  ])("rejects %s", async (_case, body, details) => {
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "elegan-01", body).expect(422);

    expect(res.body.error.details).toEqual(details);
  });

  it("returns 404 for an unknown template", async () => {
    const agent = await loggedInAgent();
    const res = await putTemplate(agent, "tidak-ada", { price: 1000 }).expect(404);
    expect(res.body.error).toEqual({ code: "NOT_FOUND", message: "Template tidak ditemukan" });
  });
});

describe("GET /api/public/templates (catalog, fitur 14)", () => {
  it("needs no login and lists only active, available templates with their price", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });

    const res = await request(createApp()).get("/api/public/templates").expect(200);

    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.data.items).toEqual([
      {
        slug: "elegan-01",
        name: "Gading Kencana",
        categoryCode: "pernikahan",
        categoryLabel: "Pernikahan",
        styles: [
          { code: "elegan", label: "Elegan" },
          { code: "floral", label: "Floral & Alam" },
        ],
        isFeatured: false,
        price: 150_000,
        thumbnailUrl: "/templates/elegan-01/thumbnail.jpg",
        demoPath: "/demo/elegan-01",
      },
    ]);
  });

  it("follows the registry order and drops templates removed from code", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    for (const slug of [...codeSlugs, "dummy-uji"]) await setTemplate(slug, { price: 100_000, isActive: true });
    // Removed from code: the sync marks it unavailable and inactive.
    await syncTemplates();
    // Even if the row were left active by hand, a template unknown to the code is never sold.
    await setTemplate("dummy-uji", { isActive: true, isAvailable: true });

    const res = await request(createApp()).get("/api/public/templates").expect(200);

    expect(res.body.data.items.map((item: { slug: string }) => item.slug)).toEqual(codeSlugs);
  });

  it("is empty when no template is active", async () => {
    await syncTemplates();
    const res = await request(createApp()).get("/api/public/templates").expect(200);
    expect(res.body.data.items).toEqual([]);
  });
});

describe("featured templates (fitur 18 rules 6–8)", () => {
  it("features and unfeatures a template, and shows the flag in the catalog", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });
    const agent = await loggedInAgent();

    const featured = await putTemplate(agent, "elegan-01", { isFeatured: true }).expect(200);
    expect(featured.body.data).toMatchObject({ isFeatured: true, isActive: true, price: 150_000 });
    const catalog = await request(createApp()).get("/api/public/templates").expect(200);
    expect(catalog.body.data.items[0]).toMatchObject({ slug: "elegan-01", isFeatured: true });

    const unfeatured = await putTemplate(agent, "elegan-01", { isFeatured: false }).expect(200);
    expect(unfeatured.body.data.isFeatured).toBe(false);
  });

  it("can feature an inactive template and keeps the flag when a template is deactivated", async () => {
    await syncTemplates();
    await setTemplate("elegan-01", { price: 150_000, isActive: true });
    const agent = await loggedInAgent();

    await putTemplate(agent, "modern-01", { isFeatured: true }).expect(200);
    await putTemplate(agent, "elegan-01", { isFeatured: true }).expect(200);
    const deactivated = await putTemplate(agent, "elegan-01", { isActive: false }).expect(200);

    expect(deactivated.body.data).toMatchObject({ isActive: false, isFeatured: true });
  });

  it("refuses a 9th featured template, but accepts featuring one that already is", async () => {
    await syncTemplates();
    const [ninth, ...firstEight] = codeSlugs.slice(0, 9).reverse();
    for (const slug of firstEight) await setTemplate(slug, { isFeatured: true });
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, ninth!, { isFeatured: true }).expect(422);
    expect(res.body.error.details).toEqual([{ path: "isFeatured", message: FEATURED_LIMIT_MESSAGE }]);
    expect((await prisma.template.findUniqueOrThrow({ where: { slug: ninth! } })).isFeatured).toBe(false);

    await putTemplate(agent, firstEight[0]!, { isFeatured: true }).expect(200);
  });

  it("refuses to feature a template removed from code", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await syncTemplates();
    const agent = await loggedInAgent();

    const res = await putTemplate(agent, "dummy-uji", { isFeatured: true }).expect(409);
    expect(res.body.error).toEqual({ code: "CONFLICT", message: FEATURE_UNAVAILABLE_MESSAGE });
  });

  it("unfeatures a template when the sync finds it removed from code", async () => {
    await syncTemplates([...templates, dummyTemplate]);
    await setTemplate("dummy-uji", { isFeatured: true });

    await syncTemplates();

    expect(await prisma.template.findUniqueOrThrow({ where: { slug: "dummy-uji" } })).toMatchObject({
      isAvailable: false,
      isFeatured: false,
    });
  });

  it("rejects a featured template that is unavailable even when written directly", async () => {
    await syncTemplates();
    await expect(setTemplate("elegan-01", { isFeatured: true, isAvailable: false })).rejects.toThrow();
  });
});
