import { categories, type AnyCategoryDefinition, type InvitationContent } from "@come/shared";
import type { Prisma } from "../../generated/prisma/client";
import { logger } from "../../shared/lib/logger";
import { invitationRepository } from "./invitation.repository";

/**
 * Creates the demo invitation of every category that has none (docs/features/04-undangan.md
 * rule 23), from the category's demoContent in code. Called by the category sync at API
 * start. An existing demo is NEVER overwritten: the admin may have edited it.
 *
 * @returns codes of the categories whose demo was created by this run.
 */
export async function ensureDemoInvitations(
  registry: readonly AnyCategoryDefinition[] = categories,
): Promise<string[]> {
  const existing = new Set((await invitationRepository.findDemoIds()).map((row) => row.categoryCode));
  const missing = registry.filter((category) => !existing.has(category.code));
  if (missing.length === 0) return [];

  await invitationRepository.createMissingDemos(
    missing.map((category): Prisma.InvitationCreateManyInput => {
      const content = structuredClone(category.demoContent) as InvitationContent;
      const typed = content as Parameters<AnyCategoryDefinition["getTitle"]>[0];
      const eventDate = category.getEventDate(typed);
      return {
        isDemo: true,
        categoryCode: category.code,
        content: content as unknown as Prisma.InputJsonValue,
        title: category.getTitle(typed),
        eventDate: eventDate ? new Date(`${eventDate}T00:00:00.000Z`) : null,
        // A demo has no slug, template, preview link or end date; status is unused.
        status: "DRAFT",
      };
    }),
  );

  const created = missing.map((category) => category.code);
  logger.info("Demo invitations created", { categories: created });
  return created;
}
