import {
  DASHBOARD_ENDING_SOON_DAYS,
  DASHBOARD_ENDING_SOON_LIMIT,
  DASHBOARD_PAID_NOT_PUBLISHED_DAYS,
  DASHBOARD_SHORT_LIST_LIMIT,
  EFFECTIVE_STATUSES,
  addDays,
  endOfDayWib,
  getEffectiveStatus,
  todayWib,
  type DashboardSummary,
  type EffectiveStatus,
} from "@come/shared";
import type { Prisma } from "../../generated/prisma/client";
import { statusWhere } from "../invitation";
import { paymentService } from "../payment";
import { dashboardRepository } from "./dashboard.repository";

/** Every number and list leaves the demo invitations out (rule 1). */
const notDemo = { isDemo: false } as const;

/** docs/features/13-dashboard-admin.md §5. `now` is a parameter so tests can fix the clock. */
export const dashboardService = {
  async summary(now: Date = new Date()): Promise<DashboardSummary> {
    const today = todayWib(now);
    const [year, month] = today.split("-").map(Number) as [number, number];

    // Rule 6: AKTIF (ends_at not passed yet) and ends by 23:59:59 WIB of the 7th day after today.
    const endingSoonWhere: Prisma.InvitationWhereInput = {
      ...notDemo,
      status: "ACTIVE",
      endsAt: { gte: now, lte: endOfDayWib(addDays(today, DASHBOARD_ENDING_SOON_DAYS)) },
    };
    // Rule 10, same as the notice in the invitation header (fitur 12 rule 10).
    const unpaidWhere: Prisma.InvitationWhereInput = {
      ...notDemo,
      activatedAt: { not: null },
      payments: { none: {} },
    };

    // Fitur 16 rule 23: bought online, paid at least 7 days ago, still DRAF.
    const paidNotPublishedWhere: Prisma.InvitationWhereInput = {
      ...notDemo,
      source: "ONLINE",
      status: "DRAFT",
      order: { paidAt: { lte: new Date(now.getTime() - DASHBOARD_PAID_NOT_PUBLISHED_DAYS * 24 * 60 * 60 * 1000) } },
    };

    const [counts, revenue, endingSoon, recentDrafts, unpaid, paidNotPublished] = await Promise.all([
      dashboardRepository.countEach(EFFECTIVE_STATUSES.map((status) => ({ ...notDemo, ...statusWhere(status, now) }))),
      paymentService.revenueOfMonth(year, month),
      dashboardRepository.findEndingSoon(endingSoonWhere, DASHBOARD_ENDING_SOON_LIMIT),
      dashboardRepository.findRecentDrafts({ ...notDemo, ...statusWhere("DRAF", now) }, DASHBOARD_SHORT_LIST_LIMIT),
      dashboardRepository.findUnpaidActivated(unpaidWhere, DASHBOARD_SHORT_LIST_LIMIT),
      dashboardRepository.findPaidNotPublished(paidNotPublishedWhere, DASHBOARD_SHORT_LIST_LIMIT),
    ]);

    const statusCounts = Object.fromEntries(
      EFFECTIVE_STATUSES.map((status, index) => [status, counts[index] ?? 0]),
    ) as Record<EffectiveStatus, number>;

    return {
      statusCounts,
      revenueThisMonth: { year, month, ...revenue },
      endingSoon: {
        items: endingSoon.rows.map((row) => ({
          id: row.id,
          title: row.title,
          slug: row.slug ?? "",
          customerName: row.customerName,
          customerPhone: row.customerPhone,
          endsAt: row.endsAt!.toISOString(), // the where-clause requires ends_at
        })),
        total: endingSoon.total,
      },
      recentDrafts: recentDrafts.map((row) => ({
        id: row.id,
        title: row.title,
        customerName: row.customerName,
        updatedAt: row.updatedAt.toISOString(),
      })),
      unpaidActivated: {
        items: unpaid.rows.map((row) => ({
          id: row.id,
          title: row.title,
          customerName: row.customerName,
          status: getEffectiveStatus(row, now),
          activatedAt: row.activatedAt!.toISOString(), // the where-clause requires activated_at
        })),
        total: unpaid.total,
      },
      paidNotPublished: {
        items: paidNotPublished.rows.map((row) => ({
          id: row.id,
          title: row.title,
          customerName: row.customerName,
          customerPhone: row.customerPhone,
          paidAt: row.order!.paidAt!.toISOString(), // the where-clause requires a paid order
        })),
        total: paidNotPublished.total,
      },
      today,
    };
  },
};
