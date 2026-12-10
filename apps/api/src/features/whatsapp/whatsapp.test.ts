import {
  GUEST_READ_ONLY_MESSAGE,
  WA_MESSAGE_READ_ONLY_MESSAGE,
  pernikahan,
  templates,
  type GuestItem,
  type InvitationDetail,
  type WaMessageDetail,
} from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { ensureDemoInvitations } from "../invitation";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";
import { whatsappService } from "./whatsapp.service";

type Agent = ReturnType<typeof request.agent>;

const DAY_MS = 24 * 60 * 60 * 1000;
const TEMPLATE = templates[0]!.slug;
const CUSTOMER = { kind: "customer" } as const;
const OWN_MESSAGE = "Halo {nama_tamu}, datang ya ke {judul_acara}: {link_undangan} 🙏";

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

/** An ACTIVE invitation with the demo content ("Budi & Ani"); `data` changes that. */
async function invitation(agent: Agent, slug = "budi-ani", data: Prisma.InvitationUpdateInput = {}): Promise<string> {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  const created: InvitationDetail = res.body.data;
  const content = pernikahan.demoContent;
  await prisma.invitation.update({
    where: { id: created.id },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
      title: pernikahan.getTitle(content),
      eventDate: new Date(`${pernikahan.getEventDate(content)}T00:00:00.000Z`),
      status: "ACTIVE",
      activatedAt: new Date(),
      endsAt: new Date(Date.now() + 30 * DAY_MS),
      ...data,
    },
  });
  return created.id;
}

function guest(invitationId: string, name = "Pak Ahmad", phone = "6281234567890", code = "k7x2p9") {
  return prisma.guest.create({ data: { invitationId, name, phone, code, source: "ADMIN" } });
}

const messagePath = (id: string) => `/api/admin/invitations/${id}/wa-message`;
const sentPath = (id: string, guestId: string) => `/api/admin/invitations/${id}/guests/${guestId}/sent`;

async function defaultMessage(): Promise<string> {
  const row = await prisma.categorySetting.findUniqueOrThrow({ where: { categoryCode: "pernikahan" } });
  return row.defaultWaMessage;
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
  await syncCategories();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
  await ensureDemoInvitations();
});
afterAll(closeDatabase);

describe("GET /api/admin/invitations/:id/wa-message", () => {
  it("follows the category default while the invitation has no message of its own", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);

    const res = await agent.get(messagePath(id)).expect(200);
    const detail: WaMessageDetail = res.body.data;
    expect(detail).toEqual({
      message: await defaultMessage(),
      isDefault: true,
      defaultMessage: await defaultMessage(),
      context: { title: "Budi & Ani", eventDate: pernikahan.demoContent.cover.data.tanggalUtama },
    });
    expect(detail).not.toHaveProperty("variables");
  });

  it("gives the invitation's own message", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { waMessage: OWN_MESSAGE });

    const res = await agent.get(messagePath(id)).expect(200);
    expect(res.body.data).toMatchObject({ message: OWN_MESSAGE, isDefault: false, defaultMessage: await defaultMessage() });
  });

  it("works for a draft with an empty title and date", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { status: "DRAFT", title: "", eventDate: null });

    const res = await agent.get(messagePath(id)).expect(200);
    expect(res.body.data.context).toEqual({ title: "", eventDate: null });
  });
});

describe("PUT /api/admin/invitations/:id/wa-message", () => {
  it("saves the invitation's own message, trimmed and with \\n line breaks", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);

    const res = await agent
      .put(messagePath(id))
      .set("Origin", FRONTEND_ORIGIN)
      .send({ message: `  Halo\r\n${OWN_MESSAGE}\r\n ` })
      .expect(200);
    expect(res.body.data).toMatchObject({ message: `Halo\n${OWN_MESSAGE}`, isDefault: false });
    const row = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(row.waMessage).toBe(`Halo\n${OWN_MESSAGE}`);
  });

  it("rejects a message without {link_undangan}, an empty one and one over 1000 characters", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);

    for (const [message, error] of [
      ["Halo {nama_tamu}", "Pesan wajib mengandung {link_undangan}"],
      ["   ", "Pesan wajib diisi"],
      ["{link_undangan}" + "x".repeat(986), "Pesan maksimal 1000 karakter"],
    ] as const) {
      const res = await agent.put(messagePath(id)).set("Origin", FRONTEND_ORIGIN).send({ message }).expect(422);
      expect(res.body.error.details).toEqual([{ path: "message", message: error }]);
    }
    const row = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    expect(row.waMessage).toBeNull();
  });

  it("stores null when the message is the same as the category default", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { waMessage: OWN_MESSAGE });

    const res = await agent
      .put(messagePath(id))
      .set("Origin", FRONTEND_ORIGIN)
      .send({ message: `${await defaultMessage()}\n` })
      .expect(200);
    expect(res.body.data).toMatchObject({ isDefault: true, message: await defaultMessage() });
    expect((await prisma.invitation.findUniqueOrThrow({ where: { id } })).waMessage).toBeNull();
  });

  it("works on an invitation of any status for the admin", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { status: "INACTIVE" });

    await agent.put(messagePath(id)).set("Origin", FRONTEND_ORIGIN).send({ message: OWN_MESSAGE }).expect(200);
  });
});

describe("DELETE /api/admin/invitations/:id/wa-message", () => {
  it("goes back to the category default, including later changes of that default", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { waMessage: OWN_MESSAGE });

    const res = await agent.delete(messagePath(id)).set("Origin", FRONTEND_ORIGIN).expect(200);
    expect(res.body.data).toMatchObject({ isDefault: true, message: await defaultMessage() });

    await agent
      .put("/api/admin/categories/pernikahan/wa-message")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ defaultWaMessage: "Default baru {link_undangan}" })
      .expect(200);
    const after = await agent.get(messagePath(id)).expect(200);
    expect(after.body.data).toMatchObject({ isDefault: true, message: "Default baru {link_undangan}" });
  });
});

describe("POST/DELETE /api/admin/invitations/:id/guests/:guestId/sent", () => {
  it("marks a guest as sent, again with a newer time, and back to not sent", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const ahmad = await guest(id);

    const first = await agent.post(sentPath(id, ahmad.id)).set("Origin", FRONTEND_ORIGIN).expect(200);
    const item: GuestItem = first.body.data;
    expect(item).toMatchObject({ id: ahmad.id, name: "Pak Ahmad", link: "http://localhost:3000/budi-ani?g=k7x2p9", rsvp: null });
    expect(item.sentAt).not.toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 5));
    const again = await agent.post(sentPath(id, ahmad.id)).set("Origin", FRONTEND_ORIGIN).expect(200);
    expect(new Date(again.body.data.sentAt).getTime()).toBeGreaterThan(new Date(item.sentAt!).getTime());

    const off = await agent.delete(sentPath(id, ahmad.id)).set("Origin", FRONTEND_ORIGIN).expect(200);
    expect(off.body.data.sentAt).toBeNull();
    expect((await prisma.guest.findUniqueOrThrow({ where: { id: ahmad.id } })).sentAt).toBeNull();
  });

  it("is counted in the guest list", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const ahmad = await guest(id);
    await guest(id, "Bu Siti", "6281234567891", "m3n4p5");

    await agent.post(sentPath(id, ahmad.id)).set("Origin", FRONTEND_ORIGIN).expect(200);
    const list = await agent.get(`/api/admin/invitations/${id}/guests?sent=yes&page=1&pageSize=50`).expect(200);
    expect(list.body.data.counts).toEqual({ total: 2, sent: 1 });
    expect(list.body.data.items.map((row: GuestItem) => row.name)).toEqual(["Pak Ahmad"]);
  });

  it("gives 404 for a guest of another invitation or an unknown guest", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const other = await invitation(agent, "andi-sari");
    const stranger = await guest(other);

    await agent.post(sentPath(id, stranger.id)).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.delete(sentPath(id, "not-a-uuid")).set("Origin", FRONTEND_ORIGIN).expect(404);
    expect((await prisma.guest.findUniqueOrThrow({ where: { id: stranger.id } })).sentAt).toBeNull();
  });

  it("lets the admin mark guests of an invitation that is not active", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { status: "DRAFT" });
    const ahmad = await guest(id);

    await agent.post(sentPath(id, ahmad.id)).set("Origin", FRONTEND_ORIGIN).expect(200);
  });
});

describe("demo invitation and login", () => {
  it("every WhatsApp endpoint of the demo invitation gives 404", async () => {
    const agent = await loggedInAgent();
    const demo = await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } });
    const someGuestId = "0190f2a0-0000-7000-8000-000000000000";

    await agent.get(messagePath(demo.id)).expect(404);
    await agent.put(messagePath(demo.id)).set("Origin", FRONTEND_ORIGIN).send({ message: OWN_MESSAGE }).expect(404);
    await agent.delete(messagePath(demo.id)).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.post(sentPath(demo.id, someGuestId)).set("Origin", FRONTEND_ORIGIN).expect(404);
    await agent.delete(sentPath(demo.id, someGuestId)).set("Origin", FRONTEND_ORIGIN).expect(404);
  });

  it("needs an admin login", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    await request(createApp()).get(messagePath(id)).expect(401);
  });
});

describe("customer actor (portal routes come with fitur 11)", () => {
  it("changes the message and marks guests only while AKTIF", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent);
    const ahmad = await guest(id);

    await whatsappService.saveMessage(id, { message: OWN_MESSAGE }, CUSTOMER);
    expect((await whatsappService.setSent(id, ahmad.id, true, CUSTOMER)).sentAt).not.toBeNull();
    expect((await whatsappService.resetMessage(id, CUSTOMER)).isDefault).toBe(true);
  });

  it("only sees the message of an ended invitation", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani", { endsAt: new Date(Date.now() - DAY_MS), waMessage: OWN_MESSAGE });
    const ahmad = await guest(id);

    expect((await whatsappService.getMessage(id, CUSTOMER)).message).toBe(OWN_MESSAGE);
    for (const write of [
      whatsappService.saveMessage(id, { message: OWN_MESSAGE }, CUSTOMER),
      whatsappService.resetMessage(id, CUSTOMER),
    ]) {
      const error = await serviceError(write);
      expect(error).toMatchObject({ status: 403, message: WA_MESSAGE_READ_ONLY_MESSAGE });
    }
    const sent = await serviceError(whatsappService.setSent(id, ahmad.id, true, CUSTOMER));
    expect(sent).toMatchObject({ status: 403, message: GUEST_READ_ONLY_MESSAGE });
  });

  it("is closed for a draft or inactive invitation", async () => {
    const agent = await loggedInAgent();
    const draft = await invitation(agent, "budi-ani", { status: "DRAFT" });
    const inactive = await invitation(agent, "andi-sari", { status: "INACTIVE" });

    for (const id of [draft, inactive]) {
      expect(await serviceError(whatsappService.getMessage(id, CUSTOMER))).toMatchObject({ status: 403 });
    }
  });
});
