import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { ADMIN_SESSION_COOKIE } from "../../shared/lib/session";
import { authService } from "./auth.service";

const credentials = { email: TEST_ADMIN.email, password: TEST_ADMIN.password };

/** supertest "agent" keeps cookies between requests, like one browser. */
async function loggedInAgent(app = createApp(), body = credentials) {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").set("Origin", FRONTEND_ORIGIN).send(body).expect(200);
  return agent;
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe("POST /api/auth/login", () => {
  it("logs in an active admin and sets an httpOnly session cookie", async () => {
    const admin = await createTestAdmin();
    const res = await request(createApp()).post("/api/auth/login").send(credentials).expect(200);

    expect(res.body).toEqual({ data: { id: admin.id, name: admin.name, email: admin.email } });
    const cookie = res.get("Set-Cookie")?.[0] ?? "";
    expect(cookie).toContain(`${ADMIN_SESSION_COOKIE}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");

    const stored = await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } });
    expect(stored.lastLoginAt).not.toBeNull();
  });

  it("accepts the email in any case and with surrounding spaces", async () => {
    await createTestAdmin();
    await request(createApp())
      .post("/api/auth/login")
      .send({ email: "  ADMIN@Example.com ", password: TEST_ADMIN.password })
      .expect(200);
  });

  it("returns the same 401 message for wrong password, unknown email and inactive admin", async () => {
    const admin = await createTestAdmin();
    await createTestAdmin({ email: "nonaktif@example.com" });
    await authService.deactivateAdmin("nonaktif@example.com");
    const app = createApp();

    const attempts = [
      { email: admin.email, password: "salah-sekali" },
      { email: "tidak-ada@example.com", password: TEST_ADMIN.password },
      { email: "nonaktif@example.com", password: TEST_ADMIN.password },
    ];
    for (const body of attempts) {
      const res = await request(app).post("/api/auth/login").send(body).expect(401);
      expect(res.body.error).toEqual({ code: "UNAUTHENTICATED", message: "Email atau password salah" });
    }
  });

  it("returns 422 with field details for invalid input", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .send({ email: "bukan-email", password: "" })
      .expect(422);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    const paths = res.body.error.details.map((detail: { path: string }) => detail.path);
    expect(paths).toEqual(expect.arrayContaining(["email", "password"]));
  });

  it("blocks the 6th failed attempt for the same IP + email within 15 minutes", async () => {
    await createTestAdmin();
    const app = createApp();
    const wrong = { email: TEST_ADMIN.email, password: "salah-sekali" };

    for (let i = 0; i < 5; i++) {
      await request(app).post("/api/auth/login").send(wrong).expect(401);
    }
    const blocked = await request(app).post("/api/auth/login").send(credentials).expect(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");

    // Another email from the same IP is not affected.
    await request(app).post("/api/auth/login").send({ ...wrong, email: "lain@example.com" }).expect(401);
  });

  it("does not count successful logins toward the limit", async () => {
    await createTestAdmin();
    const app = createApp();
    for (let i = 0; i < 7; i++) {
      await request(app).post("/api/auth/login").send(credentials).expect(200);
    }
  });
});

describe("GET /api/auth/me", () => {
  it("returns 401 without a session", async () => {
    const res = await request(createApp()).get("/api/auth/me").expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns the logged-in admin", async () => {
    await createTestAdmin();
    const agent = await loggedInAgent();
    const res = await agent.get("/api/auth/me").expect(200);
    expect(res.body.data.email).toBe(TEST_ADMIN.email);
  });

  it("rejects an existing session as soon as the admin is deactivated", async () => {
    await createTestAdmin();
    const agent = await loggedInAgent();
    await authService.deactivateAdmin(TEST_ADMIN.email);
    await agent.get("/api/auth/me").expect(401);
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session", async () => {
    await createTestAdmin();
    const agent = await loggedInAgent();
    await agent.post("/api/auth/logout").set("Origin", FRONTEND_ORIGIN).expect(204);
    await agent.get("/api/auth/me").expect(401);
  });

  it("succeeds even without a session", async () => {
    await request(createApp()).post("/api/auth/logout").expect(204);
  });
});

describe("PUT /api/auth/password", () => {
  const newPassword = "password-baru-456";

  it("rejects a wrong current password on the currentPassword field", async () => {
    await createTestAdmin();
    const agent = await loggedInAgent();
    const res = await agent
      .put("/api/auth/password")
      .send({ currentPassword: "salah-sekali", newPassword })
      .expect(422);
    expect(res.body.error.details).toEqual([{ path: "currentPassword", message: "Password lama salah" }]);
  });

  it("rejects a new password that is too short or equal to the old one", async () => {
    await createTestAdmin();
    const agent = await loggedInAgent();
    await agent.put("/api/auth/password").send({ currentPassword: TEST_ADMIN.password, newPassword: "pendek" }).expect(422);
    await agent
      .put("/api/auth/password")
      .send({ currentPassword: TEST_ADMIN.password, newPassword: TEST_ADMIN.password })
      .expect(422);
  });

  it("changes the password, keeps this session and logs out other sessions", async () => {
    await createTestAdmin();
    const app = createApp();
    const thisDevice = await loggedInAgent(app);
    const otherDevice = await loggedInAgent(app);

    await thisDevice.put("/api/auth/password").send({ currentPassword: TEST_ADMIN.password, newPassword }).expect(204);

    await thisDevice.get("/api/auth/me").expect(200);
    await otherDevice.get("/api/auth/me").expect(401);
    await request(app).post("/api/auth/login").send(credentials).expect(401);
    await request(app).post("/api/auth/login").send({ email: TEST_ADMIN.email, password: newPassword }).expect(200);
  });

  it("requires a session", async () => {
    await request(createApp()).put("/api/auth/password").send({}).expect(401);
  });
});

describe("request guards", () => {
  it("rejects state-changing requests from another origin", async () => {
    await createTestAdmin();
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", "https://situs-jahat.example")
      .send(credentials)
      .expect(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects non-JSON bodies", async () => {
    await request(createApp())
      .post("/api/auth/login")
      .set("Content-Type", "text/plain")
      .send("email=a&password=b")
      .expect(415);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email":')
      .expect(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("returns a JSON 404 for unknown endpoints", async () => {
    const res = await request(createApp()).get("/api/tidak-ada").expect(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("authService.createAdmin (CLI)", () => {
  it("stores a bcrypt hash, never the plain password", async () => {
    const admin = await createTestAdmin();
    const stored = await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } });
    expect(stored.passwordHash).not.toContain(TEST_ADMIN.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("rejects a duplicate email regardless of case", async () => {
    await createTestAdmin();
    await expect(createTestAdmin({ email: "ADMIN@example.com" })).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
