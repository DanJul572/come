import { endOfDayWib, templates, type DashboardSummary, type EffectiveStatus, type InvitationListPage } from "@come/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FRONTEND_ORIGIN, TEST_ADMIN, createTestAdmin, resetDatabase } from "../../../test/helpers";
import { createApp } from "../../app";
import type { Prisma } from "../../generated/prisma/client";
import { closeDatabase, prisma } from "../../shared/lib/database";
import { syncCategories } from "../category";
import { syncTemplates } from "../template";
import { dashboardService } from "./dashboard.service";

type Agent = ReturnType<typeof request.agent>;

const TEMPLATE = templates[0]!.slug;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Thursday 10 December 2026, 15.00 WIB. */
const NOW = new Date("2026-12-10T08:00:00Z");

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

/** A DRAF invitation made through the API, then moved to the wanted state directly in the database. */
async function invitation(agent: Agent, slug: string, data: Prisma.InvitationUpdateInput = {}): Promise<string> {
  const res = await agent
    .post("/api/admin/invitations")
    .set("Origin", FRONTEND_ORIGIN)
    .send({ categoryCode: "pernikahan", templateSlug: TEMPLATE, slug })
    .expect(201);
  const id: string = res.body.data.id;
  if (Object.keys(data).length > 0) await prisma.invitation.update({ where: { id }, data });
  return id;
}

const active = (endsAt: Date, extra: Prisma.InvitationUpdateInput = {}): Prisma.InvitationUpdateInput => ({
  status: "ACTIVE",
  activatedAt: new Date(NOW.getTime() - 30 * DAY_MS),
  endsAt,
  ...extra,
});

async function pay(invitationId: string, amount: number, paidAt: string): Promise<void> {
  await prisma.payment.create({
    data: { invitationId, amount, paidAt: new Date(`${paidAt}T00:00:00Z`), method: "TRANSFER" },
  });
}

async function demoId(): Promise<string> {
  return (await prisma.invitation.findFirstOrThrow({ where: { isDemo: true } })).id;
}

beforeEach(async () => {
  await resetDatabase();
  await syncCategories();
  await syncTemplates();
  await prisma.template.update({ where: { slug: TEMPLATE }, data: { price: 150_000, isActive: true } });
});

afterAll(closeDatabase);

describe("GET /api/admin/dashboard/summary", () => {
  it("is admin-only", async () => {
    await request(createApp()).get("/api/admin/dashboard/summary").expect(401);
  });

  it("counts each status like the filtered invitation list, without the demo (rules 1 and 4)", async () => {
    const agent = await loggedInAgent();
    const now = Date.now();
    await invitation(agent, "draf-satu");
    await invitation(agent, "draf-dua");
    await invitation(agent, "aktif", active(new Date(now + 30 * DAY_MS)));
    await invitation(agent, "nonaktif", { status: "INACTIVE", activatedAt: new Date(now - DAY_MS) });
    await invitation(agent, "berakhir", active(new Date(now - DAY_MS)));
    // An active demo would count as AKTIF if it were included.
    await prisma.invitation.update({ where: { id: await demoId() }, data: active(new Date(now + DAY_MS)) });

    const summary: DashboardSummary = (await agent.get("/api/admin/dashboard/summary").expect(200)).body.data;
    expect(summary.statusCounts).toEqual({ DRAF: 2, AKTIF: 1, NONAKTIF: 1, BERAKHIR: 1 });

    for (const status of ["DRAF", "AKTIF", "NONAKTIF", "BERAKHIR"] as EffectiveStatus[]) {
      const list: InvitationListPage = (await agent.get(`/api/admin/invitations?status=${status}`).expect(200)).body.data;
      expect(list.total, status).toBe(summary.statusCounts[status]);
    }
  });
});

describe("ending soon (rules 6–8)", () => {
  it("lists AKTIF invitations ending by the end of the 7th day in WIB, nearest first", async () => {
    const agent = await loggedInAgent();
    const today = await invitation(agent, "hari-ini", active(endOfDayWib("2026-12-10"), { customerName: "Budi", customerPhone: "6281234567890" }));
    const day7 = await invitation(agent, "hari-ketujuh", active(endOfDayWib("2026-12-17"), { title: "Andi & Sinta" }));
    const day3a = await invitation(agent, "hari-ketiga-b", active(endOfDayWib("2026-12-13"), { title: "B" }));
    const day3b = await invitation(agent, "hari-ketiga-a", active(endOfDayWib("2026-12-13"), { title: "A" }));
    await invitation(agent, "hari-kedelapan", active(endOfDayWib("2026-12-18")));
    await invitation(agent, "sudah-berakhir", active(endOfDayWib("2026-12-09")));
    await invitation(agent, "draf", { endsAt: endOfDayWib("2026-12-12") });
    await invitation(agent, "nonaktif", { status: "INACTIVE", activatedAt: NOW, endsAt: endOfDayWib("2026-12-12") });
    await prisma.invitation.update({ where: { id: await demoId() }, data: active(endOfDayWib("2026-12-12")) });

    const { endingSoon, today: todayWib } = await dashboardService.summary(NOW);

    expect(todayWib).toBe("2026-12-10");
    expect(endingSoon.total).toBe(4);
    expect(endingSoon.items.map((item) => item.id)).toEqual([today, day3b, day3a, day7]);
    expect(endingSoon.items[0]).toEqual({
      id: today,
      title: "",
      slug: "hari-ini",
      customerName: "Budi",
      customerPhone: "6281234567890",
      endsAt: "2026-12-10T16:59:59.000Z",
    });
  });

  it("shows at most 50 rows but counts all of them (rule 7)", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "contoh", active(endOfDayWib("2026-12-12")));
    const source = await prisma.invitation.findUniqueOrThrow({ where: { id } });
    const { id: _id, slug: _slug, previewToken: _token, content, ...rest } = source;
    await prisma.invitation.createMany({
      data: Array.from({ length: 51 }, (_, index) => ({
        ...rest,
        content: content as Prisma.InputJsonValue,
        slug: `contoh-${index}`,
        previewToken: `token${String(index).padStart(27, "0")}`,
      })),
    });

    const { endingSoon } = await dashboardService.summary(NOW);
    expect(endingSoon.items).toHaveLength(50);
    expect(endingSoon.total).toBe(52);
  });
});

describe("recent drafts (rule 12)", () => {
  it("lists at most 5 DRAF invitations, most recently changed first", async () => {
    const agent = await loggedInAgent();
    // Days since the last change, in a different order than the drafts were created.
    const daysAgo = [0, 3, 5, 1, 4, 2];
    const ids: string[] = [];
    for (const [index, days] of daysAgo.entries()) {
      ids.push(
        await invitation(agent, `draf-${index}`, {
          customerName: `Pemesan ${index}`,
          updatedAt: new Date(NOW.getTime() - days * DAY_MS),
        }),
      );
    }
    await invitation(agent, "aktif", active(endOfDayWib("2027-01-10")));

    const { recentDrafts, statusCounts } = await dashboardService.summary(NOW);
    expect(statusCounts.DRAF).toBe(6);
    expect(recentDrafts.map((item) => item.id)).toEqual([ids[0], ids[3], ids[5], ids[1], ids[4]]);
    expect(recentDrafts[0]).toMatchObject({ customerName: "Pemesan 0", updatedAt: NOW.toISOString() });
  });
});

describe("activated without a payment (rules 10–11)", () => {
  it("lists invitations activated once that have no payment, newest activation first", async () => {
    const agent = await loggedInAgent();
    const ended = await invitation(agent, "berakhir", active(endOfDayWib("2026-12-01"), { activatedAt: new Date("2026-11-01T00:00:00Z") }));
    const inactive = await invitation(agent, "nonaktif", { status: "INACTIVE", activatedAt: new Date("2026-12-05T00:00:00Z") });
    const paid = await invitation(agent, "sudah-bayar", active(endOfDayWib("2027-01-10")));
    await pay(paid, 150_000, "2026-12-01");
    await invitation(agent, "draf");
    await prisma.invitation.update({ where: { id: await demoId() }, data: active(endOfDayWib("2027-01-10")) });

    const { unpaidActivated } = await dashboardService.summary(NOW);
    expect(unpaidActivated.total).toBe(2);
    expect(unpaidActivated.items).toEqual([
      { id: inactive, title: "", customerName: null, status: "NONAKTIF", activatedAt: "2026-12-05T00:00:00.000Z" },
      { id: ended, title: "", customerName: null, status: "BERAKHIR", activatedAt: "2026-11-01T00:00:00.000Z" },
    ]);
  });
});

describe("revenue this month (rule 5)", () => {
  it("sums the payments of the current WIB month, without the demo", async () => {
    const agent = await loggedInAgent();
    const id = await invitation(agent, "budi-ani");
    await pay(id, 100_000, "2026-11-30");
    await pay(id, 150_000, "2026-12-01");
    await pay(id, 50_000, "2026-12-10");
    await pay(await demoId(), 999_000, "2026-12-05");

    expect((await dashboardService.summary(NOW)).revenueThisMonth).toEqual({
      year: 2026,
      month: 12,
      amount: 200_000,
      count: 2,
    });
    // 30 Nov 18.00 UTC is already 1 December 01.00 WIB.
    const justAfterMidnightWib = new Date("2026-11-30T18:00:00Z");
    expect((await dashboardService.summary(justAfterMidnightWib)).revenueThisMonth).toMatchObject({ month: 12, amount: 200_000 });
    const lastHourOfNovemberWib = new Date("2026-11-30T16:00:00Z");
    expect((await dashboardService.summary(lastHourOfNovemberWib)).revenueThisMonth).toEqual({
      year: 2026,
      month: 11,
      amount: 100_000,
      count: 1,
    });
  });
});
