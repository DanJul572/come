import { prisma } from "../../shared/lib/database";

/** The setting row together with the name of the admin who last changed it. */
const withEditor = { updatedBy: { select: { name: true } } } as const;

/** Database access for the category feature: queries only, no business rules. */
export const categoryRepository = {
  findByCode(categoryCode: string) {
    return prisma.categorySetting.findUnique({ where: { categoryCode }, include: withEditor });
  },

  async findAllCodes(): Promise<string[]> {
    const rows = await prisma.categorySetting.findMany({ select: { categoryCode: true } });
    return rows.map((row) => row.categoryCode);
  },

  /**
   * Inserts rows that do not exist yet and leaves existing rows untouched
   * (ON CONFLICT DO NOTHING), so it is safe when two API processes start together.
   */
  createMissing(rows: { categoryCode: string; defaultWaMessage: string }[]) {
    return prisma.categorySetting.createMany({ data: rows, skipDuplicates: true });
  },

  /** Upsert, not update: still works if the row is missing because the sync has not run. */
  saveWaMessage(categoryCode: string, defaultWaMessage: string, adminId: string) {
    return prisma.categorySetting.upsert({
      where: { categoryCode },
      create: { categoryCode, defaultWaMessage, updatedById: adminId },
      update: { defaultWaMessage, updatedById: adminId },
      include: withEditor,
    });
  },
};

export type CategorySettingWithEditor = NonNullable<Awaited<ReturnType<typeof categoryRepository.findByCode>>>;
