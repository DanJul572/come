import {
  MUSIC_NOT_SELECTABLE_MESSAGE,
  PORTAL_EDIT_CONFLICT_MESSAGE,
  PORTAL_READ_ONLY_MESSAGE,
  RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
  SLUG_LOCKED_MESSAGE,
  SLUG_TAKEN_MESSAGE,
  createDefaultContent,
  endOfDayWib,
  getCategory,
  getContentValidationMode,
  getEffectiveStatus,
  PUBLISH_EVENT_PASSED_MESSAGE,
  PUBLISH_FAILED_MESSAGE,
  canChangeInPortal,
  getPortalAccessLevel,
  getSlugFormatError,
  onlineEndsAtDay,
  toWibDate,
  validateContent,
  type AnyCategoryDefinition,
  type ApiErrorDetail,
  type CheckSlugQuery,
  type ContentIssue,
  type CreateInvitationData,
  type DeleteInvitationInput,
  type EffectiveStatus,
  type InvitationActivation,
  type InvitationContent,
  type InvitationDetail,
  type InvitationListItem,
  type InvitationListPage,
  type InvitationPortalAccess,
  type ListInvitationsQuery,
  type PortalContent,
  type PortalSettings,
  type PublishResult,
  type SaveInvitationContentInput,
  type SlugAvailability,
  type UpdateDemoMusicInput,
  type UpdateInvitationSettingsData,
  type UpdatePortalSettingsData,
} from "@come/shared";
import { randomBytes } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/errors/AppError";
import { config } from "../../shared/lib/config";
import { logger, serializeError } from "../../shared/lib/logger";
import { decryptPin, encryptPin, generatePin, generateToken } from "../../shared/lib/crypto";
import { copyStarterImages, loadStarterAssets, mediaService, type StarterAsset } from "../media";
import {
  invitationRepository,
  isForeignKeyViolation,
  isUniqueViolation,
  type InvitationRow,
} from "./invitation.repository";

/**
 * Business rules of invitations: docs/features/04-undangan.md §4–§5.
 * Content rules live in the category definitions (@come/shared); this service decides
 * WHICH validation applies and keeps title / event_date in line with the content.
 */

export const EDIT_CONFLICT_MESSAGE =
  "Undangan sudah diubah oleh admin lain atau customer. Muat ulang halaman untuk melihat perubahan terbaru.";

/**
 * Who changes content or settings: an admin, or the customer through the portal
 * (docs/features/15-konten-customer.md). The customer's saves leave updated_by empty.
 */
export type InvitationActor = { kind: "admin"; adminId: string } | { kind: "customer" };

function authorship(actor: InvitationActor) {
  return actor.kind === "admin"
    ? { updatedById: actor.adminId, updatedVia: "ADMIN" as const }
    : { updatedById: null, updatedVia: "PORTAL" as const };
}
export const TEMPLATE_UNAVAILABLE_MESSAGE = "Template tidak tersedia, ganti template di tab Pengaturan";
export const TEMPLATE_NOT_SELECTABLE_MESSAGE = "Template ini tidak bisa dipilih";
export const ENDS_AT_REQUIRED_MESSAGE = "Tanggal berakhir wajib diisi";
export const ENDS_AT_PAST_MESSAGE = "Tanggal berakhir sudah lewat";
export const ENDS_AT_REQUIRED_WHILE_ACTIVE_MESSAGE = "Tanggal berakhir wajib diisi selama undangan aktif";
export const ACTIVATION_FAILED_MESSAGE = "Undangan belum bisa diaktifkan";
export const DELETE_CONFIRM_MISMATCH_MESSAGE = "Slug yang diketik tidak sama dengan slug undangan";
export const DELETE_ONLY_DRAFT_OR_INACTIVE_MESSAGE =
  "Hanya undangan draf atau nonaktif yang bisa dihapus. Nonaktifkan undangan terlebih dahulu.";

const TITLE_MAX_LENGTH = 200;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function appUrl(path: string): string {
  return new URL(path, config.appOrigin).toString();
}

/** @db.Date comes back as midnight UTC; the API speaks YYYY-MM-DD. */
function toIsoDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

function fromIsoDay(day: string | null): Date | null {
  return day ? new Date(`${day}T00:00:00.000Z`) : null;
}

/** Content is plain JSON data; Prisma's JSON input type just cannot see that. */
function toJson(content: InvitationContent): Prisma.InputJsonValue {
  return content as unknown as Prisma.InputJsonValue;
}

function effectiveStatusOf(row: Pick<InvitationRow, "status" | "endsAt">, now = new Date()): EffectiveStatus {
  return getEffectiveStatus({ status: row.status, endsAt: row.endsAt }, now);
}

/** The category of an invitation. Missing = it was removed from code (developer mistake). */
function requireCategoryOf(row: Pick<InvitationRow, "categoryCode">): AnyCategoryDefinition {
  const category = getCategory(row.categoryCode);
  if (!category) throw AppError.conflict(`Kategori "${row.categoryCode}" tidak ada lagi di kode`);
  return category;
}

/** title and event_date are derived from the content on every write (§4.2). */
function derivedFields(category: AnyCategoryDefinition, content: InvitationContent) {
  const typed = content as Parameters<AnyCategoryDefinition["getTitle"]>[0];
  return {
    title: category.getTitle(typed).slice(0, TITLE_MAX_LENGTH),
    eventDate: fromIsoDay(category.getEventDate(typed)),
  };
}

function toListItem(row: InvitationRow, now: Date): InvitationListItem {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug ?? "",
    categoryCode: row.categoryCode,
    categoryLabel: getCategory(row.categoryCode)?.label ?? row.categoryCode,
    templateSlug: row.templateSlug ?? "",
    templateName: row.template?.name ?? "",
    templateAvailable: row.template?.isAvailable ?? true,
    status: row.status,
    effectiveStatus: effectiveStatusOf(row, now),
    source: row.source,
    eventDate: toIsoDay(row.eventDate),
    endsAt: row.endsAt?.toISOString() ?? null,
    customerName: row.customerName,
    createdAt: row.createdAt.toISOString(),
  };
}

function toDetail(row: InvitationRow): InvitationDetail {
  return {
    id: row.id,
    isDemo: row.isDemo,
    categoryCode: row.categoryCode,
    categoryLabel: getCategory(row.categoryCode)?.label ?? row.categoryCode,
    templateSlug: row.templateSlug,
    templateName: row.template?.name ?? null,
    templateAvailable: row.template?.isAvailable ?? true,
    slug: row.slug,
    slugLocked: row.activatedAt !== null,
    title: row.title,
    eventDate: toIsoDay(row.eventDate),
    content: row.content as unknown as InvitationContent,
    status: row.status,
    effectiveStatus: effectiveStatusOf(row),
    endsAt: row.endsAt?.toISOString() ?? null,
    activatedAt: row.activatedAt?.toISOString() ?? null,
    rsvpDeadline: row.rsvpDeadline?.toISOString() ?? null,
    rsvpMaxPax: row.rsvpMaxPax,
    musicId: row.musicId,
    musicEnabled: row.musicEnabled,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    previewUrl: row.previewToken ? appUrl(`/preview/${row.previewToken}`) : null,
    publicUrl: row.slug ? appUrl(`/${row.slug}`) : null,
    paymentCount: row._count.payments,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    updatedVia: row.updatedVia,
    source: row.source,
    order: row.order
      ? { code: row.order.code, status: row.order.status, paidAt: row.order.paidAt?.toISOString() ?? null }
      : null,
  };
}

/**
 * The invitation of a portal request, if the customer may see it (fitur 15 rule 2, the
 * same rule as the portal itself). `write` = the customer wants to change something.
 */
async function requireCustomerInvitation(id: string, write: boolean): Promise<InvitationRow> {
  const row = await invitationRepository.findById(id);
  if (!row || row.isDemo) throw AppError.notFound("Undangan tidak ditemukan");
  const access = getPortalAccessLevel(row);
  if (access === "closed") throw AppError.portalClosed();
  if (write && access === "read") throw AppError.forbidden(PORTAL_READ_ONLY_MESSAGE);
  return row;
}

function toPortalContent(row: InvitationRow): PortalContent {
  return {
    categoryCode: row.categoryCode,
    templateSlug: row.templateSlug ?? "",
    content: row.content as unknown as InvitationContent,
    effectiveStatus: effectiveStatusOf(row),
    readOnly: !canChangeInPortal(getPortalAccessLevel(row)),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPortalSettings(row: InvitationRow): PortalSettings {
  return {
    title: row.title,
    slug: row.slug ?? "",
    slugLocked: row.activatedAt !== null,
    endsAt: row.endsAt?.toISOString() ?? null,
    rsvpDeadline: row.rsvpDeadline?.toISOString() ?? null,
    rsvpMaxPax: row.rsvpMaxPax,
    musicId: row.musicId,
    musicEnabled: row.musicEnabled,
    readOnly: !canChangeInPortal(getPortalAccessLevel(row)),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireInvitation(id: string): Promise<InvitationRow> {
  const row = await invitationRepository.findById(id);
  if (!row) throw AppError.notFound("Undangan tidak ditemukan");
  return row;
}

/** The demo invitation has no settings, status or slug (rule 24). */
async function requireRealInvitation(id: string): Promise<InvitationRow> {
  const row = await requireInvitation(id);
  if (row.isDemo) throw AppError.conflict("Undangan demo tidak punya pengaturan, status, maupun slug");
  return row;
}

function assertUnchanged(row: InvitationRow, updatedAt: string, actor?: InvitationActor): void {
  if (row.updatedAt.getTime() !== new Date(updatedAt).getTime()) throw editConflict(actor);
}

/** The customer is told the same thing without the word "admin" (fitur 15 rule 4). */
function editConflict(actor?: InvitationActor): AppError {
  const message = actor?.kind === "customer" ? PORTAL_EDIT_CONFLICT_MESSAGE : EDIT_CONFLICT_MESSAGE;
  return new AppError(409, "EDIT_CONFLICT", message);
}

function slugTaken(): AppError {
  return new AppError(409, "CONFLICT", SLUG_TAKEN_MESSAGE, [{ path: "slug", message: SLUG_TAKEN_MESSAGE }]);
}

/** A template for a NEW choice: same category, active and still in code (rules 7 and 12). */
async function assertSelectableTemplate(templateSlug: string, categoryCode: string): Promise<void> {
  const template = await invitationRepository.findTemplate(templateSlug);
  if (!template || template.categoryCode !== categoryCode || !template.isActive || !template.isAvailable) {
    throw AppError.invalidField("templateSlug", TEMPLATE_NOT_SELECTABLE_MESSAGE);
  }
}

/**
 * docs/features/06-musik.md rule 11: a DIFFERENT music must exist and be active; keeping
 * the current one is always allowed, also when it was deactivated meanwhile (rule 3).
 */
async function assertSelectableMusic(musicId: string | null, currentMusicId: string | null): Promise<void> {
  if (musicId === null || musicId === currentMusicId) return;
  const music = await invitationRepository.findMusic(musicId);
  if (!music || !music.isActive) throw AppError.invalidField("musicId", MUSIC_NOT_SELECTABLE_MESSAGE);
}

async function assertSlugFree(slug: string, ownId?: string): Promise<void> {
  const owner = await invitationRepository.findIdBySlug(slug);
  if (owner && owner.id !== ownId) throw slugTaken();
}

function contentIssuesToDetails(issues: ContentIssue[]): ApiErrorDetail[] {
  return issues.map(({ path, section, message }) => ({ path, section, message }));
}

/**
 * Where-clause of a status filter, evaluated by PostgreSQL so paging stays correct. Also
 * used by the dashboard counts, so a card always matches the filtered list (fitur 13 rule 4).
 */
export function statusWhere(status: EffectiveStatus | undefined, now: Date): Prisma.InvitationWhereInput {
  switch (status) {
    case undefined:
      return {};
    case "DRAF":
      return { status: "DRAFT" };
    case "NONAKTIF":
      return { status: "INACTIVE" };
    case "AKTIF":
      return { status: "ACTIVE", OR: [{ endsAt: null }, { endsAt: { gte: now } }] };
    case "BERAKHIR":
      return { status: "ACTIVE", endsAt: { lt: now } };
  }
}

/** What createFromOrder needs of an order. */
export interface OnlineOrderInput {
  categoryCode: string;
  templateSlug: string;
  customerName: string;
  customerPhone: string;
}

const TEMPORARY_SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Fitur 16 rule 13: "u-" + 8 random characters, changeable by the customer before publishing. */
async function freeTemporarySlug(tx: Prisma.TransactionClient): Promise<string> {
  for (;;) {
    const bytes = randomBytes(8);
    const slug = `u-${Array.from(bytes, (byte) => TEMPORARY_SLUG_ALPHABET[byte % 36]).join("")}`;
    if (!(await tx.invitation.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
}

/**
 * The example images of the starter content, or null to start from the empty default
 * content: the category has none, or its files cannot be read. A missing file must never
 * fail the payment that is being recorded, so it is only logged.
 */
async function loadStarterAssetsOrNull(category: AnyCategoryDefinition): Promise<StarterAsset[] | null> {
  try {
    return (await loadStarterAssets(category)) ?? null;
  } catch (error) {
    logger.error("Gambar contoh konten awal tidak bisa dibaca", { category: category.code, ...serializeError(error) });
    return null;
  }
}

function portalUrlOf(token: string): string {
  return appUrl(`/kelola/${token}`);
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export const invitationService = {
  /**
   * Fitur 16 rule 13: the invitation of a paid online order, made INSIDE the order's
   * transaction so a repeated notification never makes a second one. DRAF with its portal
   * (token + PIN) already, a temporary slug u-xxxxxxxx and the category's starter content
   * with its example images copied as media of the invitation (rule 13a).
   */
  async createFromOrder(tx: Prisma.TransactionClient, order: OnlineOrderInput): Promise<{ id: string }> {
    const category = requireCategoryOf(order);
    const assets = await loadStarterAssetsOrNull(category);
    const content = createDefaultContent(category) as InvitationContent;
    const row = await tx.invitation.create({
      data: {
        categoryCode: category.code,
        templateSlug: order.templateSlug,
        slug: await freeTemporarySlug(tx),
        content: toJson(content),
        ...derivedFields(category, content),
        source: "ONLINE",
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        previewToken: generateToken(),
        portalToken: generateToken(),
        portalPinEncrypted: encryptPin(generatePin()),
      },
      select: { id: true },
    });
    if (assets && category.starter) {
      const images = await copyStarterImages(tx, row.id, assets);
      const starterContent = category.starter.build(images) as InvitationContent;
      await tx.invitation.update({
        where: { id: row.id },
        data: { content: toJson(starterContent), ...derivedFields(category, starterContent) },
      });
    }
    return row;
  },

  /**
   * "Terbitkan" in the portal (fitur 16 rules 18–19): the activation checks of 04 §4.3, then
   * AKTIF with ends_at = min(event + 30 days, payment + 12 months). Only for a paid online
   * draft; once published only the admin changes the end date.
   */
  async publish(id: string, now: Date = new Date()): Promise<PublishResult> {
    const row = await requireCustomerInvitation(id, true);
    if (effectiveStatusOf(row, now) !== "DRAF") throw AppError.conflict("Undangan sudah diterbitkan");
    const paidAt = row.order?.paidAt;
    if (row.source !== "ONLINE" || !paidAt) throw AppError.conflict("Undangan ini tidak bisa diterbitkan dari portal");

    const details: ApiErrorDetail[] = [];
    const content = validateContent(requireCategoryOf(row), row.content, "full");
    if (!content.success) details.push(...contentIssuesToDetails(content.issues));
    const slugError = row.slug ? getSlugFormatError(row.slug) : "Slug wajib diisi";
    if (slugError) details.push({ path: "slug", message: slugError });
    if (row.template && !row.template.isAvailable) {
      details.push({ path: "templateSlug", message: "Template ini tidak tersedia lagi. Hubungi admin." });
    }
    const endsAt = endOfDayWib(onlineEndsAtDay(toIsoDay(row.eventDate), toWibDate(paidAt)));
    if (row.rsvpDeadline && row.rsvpDeadline.getTime() > endsAt.getTime()) {
      details.push({ path: "rsvpDeadline", message: `${RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE} (${toWibDate(endsAt)})` });
    }
    if (details.length > 0) throw new AppError(422, "VALIDATION_ERROR", PUBLISH_FAILED_MESSAGE, details);
    if (endsAt.getTime() <= now.getTime()) throw new AppError(422, "VALIDATION_ERROR", PUBLISH_EVENT_PASSED_MESSAGE);

    const published = await invitationRepository.updateIfStatus(id, ["DRAFT"], {
      status: "ACTIVE",
      activatedAt: now,
      endsAt,
      ...authorship({ kind: "customer" }),
    });
    if (!published) throw AppError.conflict("Status undangan baru saja berubah. Muat ulang halaman.");
    return { publicUrl: appUrl(`/${row.slug}`), endsAt: endsAt.toISOString() };
  },

  async list(query: ListInvitationsQuery): Promise<InvitationListPage> {
    const now = new Date();
    const where: Prisma.InvitationWhereInput = { isDemo: false, ...statusWhere(query.status, now) };
    if (query.category) where.categoryCode = query.category;
    if (query.source) where.source = query.source;
    if (query.q) {
      const contains = { contains: query.q, mode: "insensitive" } as const;
      where.AND = [{ OR: [{ title: contains }, { slug: contains }, { customerName: contains }] }];
    }
    const { rows, total } = await invitationRepository.findPage(
      where,
      (query.page - 1) * query.pageSize,
      query.pageSize,
    );
    return { items: rows.map((row) => toListItem(row, now)), total, page: query.page, pageSize: query.pageSize };
  },

  async getDetail(id: string): Promise<InvitationDetail> {
    return toDetail(await requireInvitation(id));
  },

  async getDemoDetail(categoryCode: string): Promise<InvitationDetail> {
    if (!getCategory(categoryCode)) throw AppError.notFound("Kategori tidak ditemukan");
    const row = await invitationRepository.findDemoByCategory(categoryCode);
    if (!row) throw AppError.notFound("Undangan demo kategori ini belum dibuat");
    return toDetail(row);
  },

  /**
   * Music of a category's demo (docs/features/07-tampilan-undangan.md §6, questionnaire
   * 07 D2): the same rules as the settings tab (06 rule 11), but without optimistic
   * locking, so it never conflicts with a content save of the demo editor.
   */
  async updateDemoMusic(categoryCode: string, input: UpdateDemoMusicInput, adminId: string): Promise<InvitationDetail> {
    if (!getCategory(categoryCode)) throw AppError.notFound("Kategori tidak ditemukan");
    const row = await invitationRepository.findDemoByCategory(categoryCode);
    if (!row) throw AppError.notFound("Undangan demo kategori ini belum dibuat");
    await assertSelectableMusic(input.musicId, row.musicId);
    try {
      const updated = await invitationRepository.update(row.id, {
        musicId: input.musicId,
        musicEnabled: input.musicEnabled,
        ...authorship({ kind: "admin", adminId }),
      });
      return toDetail(updated);
    } catch (error) {
      // The chosen music was deleted between the check and the save.
      if (isForeignKeyViolation(error)) throw AppError.invalidField("musicId", MUSIC_NOT_SELECTABLE_MESSAGE);
      throw error;
    }
  },

  /** category code → id of its demo invitation (for the category list). */
  async getDemoIds(): Promise<Map<string, string>> {
    const rows = await invitationRepository.findDemoIds();
    return new Map(rows.map((row) => [row.categoryCode, row.id]));
  },

  /** template slug → number of invitations using it (for the template list). */
  countByTemplate(): Promise<Map<string, number>> {
    return invitationRepository.countByTemplate();
  },

  /** Invitations per music id (docs/features/06-musik.md rule 9), for the music list. */
  countByMusic(): Promise<Map<string, number>> {
    return invitationRepository.countByMusic();
  },

  /** §4.1: a DRAFT with the category's default content and its own preview link. */
  async create(input: CreateInvitationData, adminId: string): Promise<InvitationDetail> {
    const category = getCategory(input.categoryCode);
    if (!category) throw AppError.invalidField("categoryCode", "Kategori tidak ditemukan");
    await assertSelectableTemplate(input.templateSlug, category.code);
    await assertSlugFree(input.slug);

    const content = createDefaultContent(category) as InvitationContent;
    try {
      const row = await invitationRepository.create({
        categoryCode: category.code,
        templateSlug: input.templateSlug,
        slug: input.slug,
        content: toJson(content),
        ...derivedFields(category, content),
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        previewToken: generateToken(),
        createdById: adminId,
        ...authorship({ kind: "admin", adminId }),
      });
      return toDetail(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken(); // taken by a parallel request
      throw error;
    }
  },

  /**
   * §4.2 and rule 8. Also used for the demo invitation (always draft validation, rule 25),
   * and by the customer in the portal (fitur 15): the same validation, never the demo.
   */
  async saveContent(id: string, input: SaveInvitationContentInput, actor: InvitationActor): Promise<InvitationDetail> {
    const row = actor.kind === "customer" ? await requireCustomerInvitation(id, true) : await requireInvitation(id);
    const category = requireCategoryOf(row);
    assertUnchanged(row, input.updatedAt, actor);

    const mode = row.isDemo ? "draft" : getContentValidationMode(effectiveStatusOf(row));
    const result = validateContent(category, input.content, mode);
    if (!result.success) {
      const message = mode === "full" ? "Konten belum lengkap" : "Konten tidak valid";
      throw new AppError(422, "VALIDATION_ERROR", message, contentIssuesToDetails(result.issues));
    }

    // Fitur 05 rule 12: images must be this invitation's media; urls come from the database.
    const content = await mediaService.resolveContentImages(id, result.content as InvitationContent);
    const saved = await invitationRepository.updateIfUnchanged(id, row.updatedAt, {
      content: toJson(content),
      ...derivedFields(category, content),
      ...authorship(actor),
    });
    if (!saved) throw editConflict(actor);
    return toDetail(await requireInvitation(id));
  },

  // ---- Customer portal (docs/features/15-konten-customer.md) ----

  async getPortalContent(id: string): Promise<PortalContent> {
    return toPortalContent(await requireCustomerInvitation(id, false));
  },

  /** PUT /api/portal/:token/content. The answer leaves out everything admin-only (rule 8). */
  async savePortalContent(id: string, input: SaveInvitationContentInput): Promise<PortalContent> {
    await this.saveContent(id, input, { kind: "customer" });
    return toPortalContent(await requireInvitation(id));
  },

  async getPortalSettings(id: string): Promise<PortalSettings> {
    return toPortalSettings(await requireCustomerInvitation(id, false));
  },

  /**
   * Rule 5: slug (only before the first activation), music and RSVP. Template, end date,
   * status and customer data stay with the admin.
   */
  async updatePortalSettings(id: string, input: UpdatePortalSettingsData): Promise<PortalSettings> {
    const row = await requireCustomerInvitation(id, true);
    const actor: InvitationActor = { kind: "customer" };
    assertUnchanged(row, input.updatedAt, actor);

    if (input.slug !== row.slug) {
      if (row.activatedAt !== null) throw AppError.invalidField("slug", SLUG_LOCKED_MESSAGE);
      await assertSlugFree(input.slug, row.id);
    }
    // 04 rule 19 against the end date the admin set (both are 23:59:59 WIB of their day).
    const rsvpDeadline = input.rsvpDeadline ? endOfDayWib(input.rsvpDeadline) : null;
    if (rsvpDeadline && row.endsAt && rsvpDeadline.getTime() > row.endsAt.getTime()) {
      throw AppError.invalidField("rsvpDeadline", RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE);
    }
    await assertSelectableMusic(input.musicId, row.musicId);

    try {
      const saved = await invitationRepository.updateIfUnchanged(id, row.updatedAt, {
        slug: input.slug,
        rsvpDeadline,
        rsvpMaxPax: input.rsvpMaxPax,
        musicId: input.musicId,
        musicEnabled: input.musicEnabled,
        ...authorship(actor),
      });
      if (!saved) throw editConflict(actor);
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken();
      if (isForeignKeyViolation(error)) throw AppError.invalidField("musicId", MUSIC_NOT_SELECTABLE_MESSAGE);
      throw error;
    }
    return toPortalSettings(await requireInvitation(id));
  },

  /** The customer's slug check: like the admin's, the invitation's own slug counts as free. */
  async checkPortalSlug(id: string, slug: string): Promise<SlugAvailability> {
    await requireCustomerInvitation(id, false);
    return this.checkSlug({ slug, invitationId: id });
  },

  /** Tab "Pengaturan" (rules 5, 7, 13–19). */
  async updateSettings(id: string, input: UpdateInvitationSettingsData, adminId: string): Promise<InvitationDetail> {
    const row = await requireRealInvitation(id);
    assertUnchanged(row, input.updatedAt);

    // Rule 7: a different template must be selectable; keeping the current one is always allowed.
    if (input.templateSlug !== row.templateSlug) {
      await assertSelectableTemplate(input.templateSlug, row.categoryCode);
    }
    // Rule 5: the slug is locked once the invitation was ever active.
    if (input.slug !== row.slug) {
      if (row.activatedAt !== null) throw AppError.invalidField("slug", SLUG_LOCKED_MESSAGE);
      await assertSlugFree(input.slug, row.id);
    }
    if (input.endsAt === null && row.status === "ACTIVE") {
      throw AppError.invalidField("endsAt", ENDS_AT_REQUIRED_WHILE_ACTIVE_MESSAGE);
    }
    // musicEnabled without musicId is refused by the request schema.
    await assertSelectableMusic(input.musicId, row.musicId);

    try {
      const saved = await invitationRepository.updateIfUnchanged(id, row.updatedAt, {
        templateSlug: input.templateSlug,
        slug: input.slug,
        // Rule 13/19: a picked DAY is stored as 23:59:59 WIB of that day.
        endsAt: input.endsAt ? endOfDayWib(input.endsAt) : null,
        rsvpDeadline: input.rsvpDeadline ? endOfDayWib(input.rsvpDeadline) : null,
        rsvpMaxPax: input.rsvpMaxPax,
        musicId: input.musicId,
        musicEnabled: input.musicEnabled,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        ...authorship({ kind: "admin", adminId }),
      });
      if (!saved) throw editConflict();
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken();
      // The chosen music was deleted between the check and the save.
      if (isForeignKeyViolation(error)) throw AppError.invalidField("musicId", MUSIC_NOT_SELECTABLE_MESSAGE);
      throw error;
    }
    return toDetail(await requireInvitation(id));
  },

  /**
   * §4.3. Every activation (also from NONAKTIF) checks content, end date and template;
   * only the FIRST one creates the portal link and PIN. All problems are reported at once.
   */
  async activate(id: string, adminId: string): Promise<InvitationActivation> {
    const row = await requireRealInvitation(id);
    const now = new Date();
    const effective = effectiveStatusOf(row, now);
    if (effective === "AKTIF") throw AppError.conflict("Undangan sudah aktif");
    if (effective === "BERAKHIR") {
      throw AppError.conflict("Undangan sudah berakhir. Ubah tanggal berakhir ke masa depan untuk mengaktifkannya kembali.");
    }

    const details: ApiErrorDetail[] = [];
    const content = validateContent(requireCategoryOf(row), row.content, "full");
    if (!content.success) details.push(...contentIssuesToDetails(content.issues));
    if (row.endsAt === null) details.push({ path: "endsAt", message: ENDS_AT_REQUIRED_MESSAGE });
    else if (row.endsAt.getTime() <= now.getTime()) details.push({ path: "endsAt", message: ENDS_AT_PAST_MESSAGE });
    if (row.template && !row.template.isAvailable) {
      details.push({ path: "templateSlug", message: TEMPLATE_UNAVAILABLE_MESSAGE });
    }
    if (details.length > 0) throw new AppError(422, "VALIDATION_ERROR", ACTIVATION_FAILED_MESSAGE, details);

    const firstActivation = row.activatedAt === null || row.portalToken === null || row.portalPinEncrypted === null;
    // An online draft already has its portal and PIN (fitur 16 rule 13): the customer keeps them.
    const hasPin = row.portalToken !== null && row.portalPinEncrypted !== null;
    const pin = hasPin ? decryptPin(row.portalPinEncrypted!) : generatePin();
    const data: Prisma.InvitationUncheckedUpdateManyInput = { status: "ACTIVE", ...authorship({ kind: "admin", adminId }) };
    if (firstActivation) {
      data.activatedAt = row.activatedAt ?? now;
      data.portalToken = row.portalToken ?? generateToken();
      if (!hasPin) data.portalPinEncrypted = encryptPin(pin);
    }

    const activated = await invitationRepository.updateIfStatus(id, ["DRAFT", "INACTIVE"], data);
    if (!activated) throw AppError.conflict("Status undangan baru saja berubah. Muat ulang halaman.");

    const updated = await requireInvitation(id);
    return {
      invitation: toDetail(updated),
      publicUrl: appUrl(`/${updated.slug}`),
      portalUrl: portalUrlOf(updated.portalToken!),
      pin,
      firstActivation,
    };
  },

  /** Rule 17: nothing is deleted; public page and portal close immediately. */
  async deactivate(id: string, adminId: string): Promise<InvitationDetail> {
    await requireRealInvitation(id);
    const deactivated = await invitationRepository.updateIfStatus(id, ["ACTIVE"], {
      status: "INACTIVE",
      ...authorship({ kind: "admin", adminId }),
    });
    if (!deactivated) throw AppError.conflict("Hanya undangan aktif atau berakhir yang bisa dinonaktifkan");
    return toDetail(await requireInvitation(id));
  },

  /**
   * Rules 21–22. Guests, RSVPs, payments and media rows go with it (cascade); the image
   * files are deleted afterwards (fitur 05 rule 17), so a failure there never blocks it.
   */
  async delete(id: string, input: DeleteInvitationInput): Promise<void> {
    const row = await requireInvitation(id);
    if (row.isDemo) throw AppError.conflict("Undangan demo tidak bisa dihapus");
    if (row.status === "ACTIVE") throw AppError.conflict(DELETE_ONLY_DRAFT_OR_INACTIVE_MESSAGE);
    if (input.confirmSlug !== row.slug) throw AppError.invalidField("confirmSlug", DELETE_CONFIRM_MISMATCH_MESSAGE);
    const files = await mediaService.filesOfInvitation(id);
    const deleted = await invitationRepository.deleteIfStatus(id, ["DRAFT", "INACTIVE"]);
    if (!deleted) throw AppError.conflict(DELETE_ONLY_DRAFT_OR_INACTIVE_MESSAGE);
    await mediaService.deleteFiles(files, { invitationId: id });
  },

  /** Rule 4: checked while the admin types. A format problem is an answer, not an error. */
  async checkSlug(query: CheckSlugQuery): Promise<SlugAvailability> {
    const slug = query.slug.trim().toLowerCase();
    const formatError = getSlugFormatError(slug);
    if (formatError) return { available: false, reason: formatError };
    const owner = await invitationRepository.findIdBySlug(slug);
    if (owner && owner.id !== query.invitationId) return { available: false, reason: SLUG_TAKEN_MESSAGE };
    return { available: true };
  },

  /** Tab "Akses Customer" (fitur 11 adds "Buat PIN Baru"). */
  async getPortalAccess(id: string): Promise<InvitationPortalAccess> {
    const row = await requireRealInvitation(id);
    return {
      previewUrl: appUrl(`/preview/${row.previewToken}`),
      publicUrl: appUrl(`/${row.slug}`),
      portalUrl: row.portalToken ? portalUrlOf(row.portalToken) : null,
      pin: row.portalPinEncrypted ? decryptPin(row.portalPinEncrypted) : null,
    };
  },
};
