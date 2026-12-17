import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../shared/lib/database";

/** Database access for the template feature: queries only, no business rules. */
export const templateRepository = {
  findMany(filter: { categoryCode?: string | undefined; isActive?: boolean | undefined }) {
    const where: Prisma.TemplateWhereInput = {};
    if (filter.categoryCode !== undefined) where.categoryCode = filter.categoryCode;
    if (filter.isActive !== undefined) where.isActive = filter.isActive;
    return prisma.template.findMany({ where });
  },

  findBySlug(slug: string) {
    return prisma.template.findUnique({ where: { slug } });
  },

  update(
    slug: string,
    data: { price?: number | undefined; isActive?: boolean | undefined; isFeatured?: boolean | undefined },
  ) {
    return prisma.template.update({ where: { slug }, data });
  },

  /** Featured templates, active or not (docs/features/18-katalog-gaya.md rule 6). */
  countFeatured() {
    return prisma.template.count({ where: { isFeatured: true } });
  },

  // ---- used by the sync at API start ----

  findAllForSync() {
    return prisma.template.findMany({ select: { slug: true, categoryCode: true, name: true, isAvailable: true } });
  },

  /**
   * Inserts rows that do not exist yet (price 0 and inactive by column default) and
   * leaves existing rows untouched, so it is safe when two API processes start together.
   */
  createMissing(rows: { slug: string; categoryCode: string; name: string }[]) {
    return prisma.template.createMany({ data: rows, skipDuplicates: true });
  },

  /** A template still in code: take its name from code and make it available again. */
  refreshFromCode(slug: string, name: string) {
    return prisma.template.update({ where: { slug }, data: { name, isAvailable: true } });
  },

  /**
   * Templates removed from code: unavailable AND inactive, so nobody can pick them anymore,
   * and no longer featured (docs/features/18-katalog-gaya.md rule 7).
   */
  markUnavailable(slugs: string[]) {
    return prisma.template.updateMany({
      where: { slug: { in: slugs } },
      data: { isAvailable: false, isActive: false, isFeatured: false },
    });
  },
};

export type TemplateRow = NonNullable<Awaited<ReturnType<typeof templateRepository.findBySlug>>>;
