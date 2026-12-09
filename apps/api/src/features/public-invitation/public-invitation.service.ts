import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  getCategory,
  getDemoPageTitle,
  getEffectiveStatus,
  getPageTitle,
  getSlugFormatError,
  getTemplateAssetUrl,
  getTemplateMeta,
  isGuestCodeFormat,
  pickEnabledSections,
  type AnyCategoryDefinition,
  type EffectiveStatus,
  type InvitationContent,
  type PublicInvitationClosed,
  type PublicInvitationResult,
  type PublicInvitationView,
  type PublicOg,
  type TemplateMeta,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { logger } from "../../shared/lib/logger";
import { guestService } from "../guest";
import { mediaService } from "../media";
import { publicInvitationRepository, type ViewRow } from "./public-invitation.repository";

/**
 * Data of the invitation pages: docs/features/07-tampilan-undangan.md §4–§9.
 * Every response is built field by field from ViewRow, so only what the page needs
 * leaves the server (rules 1–2).
 */

type ViewMode = "public" | "preview" | "demo";

/** Key of the RSVP section in every category that has one. */
const RSVP_SECTION_KEY = "rsvp";

/** A preview token is 24 base64url characters (generateToken); anything else cannot exist. */
const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

function notFound(): AppError {
  return AppError.notFound("Undangan tidak ditemukan");
}

type CategoryContent = Parameters<AnyCategoryDefinition["getTitle"]>[0];

function contentOf(row: ViewRow): InvitationContent {
  return row.content as unknown as InvitationContent;
}

/** The registered guest of ?g= (docs/features/08-tamu.md rule 5): only a guest of this invitation. */
async function findGuestByCode(invitationId: string, code: string): Promise<PublicInvitationView["guest"]> {
  return guestService.findByCode(invitationId, code);
}

async function guestOf(row: ViewRow, code: string | undefined): Promise<PublicInvitationView["guest"]> {
  if (!code || !isGuestCodeFormat(code)) return null;
  return findGuestByCode(row.id, code);
}

/**
 * docs/features/09-rsvp.md rule 3, decided here so the form closes on time even before
 * the RSVP endpoint exists. Preview ignores the status (questionnaire 07 D3): the
 * customer must see the form of a draft. The demo is always open.
 */
function isRsvpOpen(row: ViewRow, mode: ViewMode, status: EffectiveStatus, now: Date): boolean {
  if (mode === "demo") return true;
  if (!contentOf(row)[RSVP_SECTION_KEY]?.enabled) return false;
  if (row.rsvpDeadline !== null && now.getTime() > row.rsvpDeadline.getTime()) return false;
  return mode === "preview" || status === "AKTIF";
}

/** 06 rule 3: an inactive music keeps playing; only the switch and the choice matter. */
function musicOf(row: ViewRow): PublicInvitationView["music"] {
  return row.musicEnabled && row.music ? { url: row.music.url } : null;
}

function ogOf(title: string, description: string, image: string): PublicOg {
  return { title, description, image, imageWidth: OG_IMAGE_WIDTH, imageHeight: OG_IMAGE_HEIGHT };
}

/** Rule 4: the JPEG version of the cover photo, else the template's default image. */
async function ogImageOf(row: ViewRow, category: AnyCategoryDefinition, templateSlug: string): Promise<string> {
  const image = category.getOgImage(contentOf(row) as CategoryContent);
  const ogUrl = image ? await mediaService.ogUrlOf(row.id, image.mediaId) : null;
  return ogUrl ?? getTemplateAssetUrl(templateSlug, "ogDefault");
}

function closed(view: PublicInvitationClosed["view"], row: ViewRow): PublicInvitationClosed {
  const prefix = getCategory(row.categoryCode)?.ogTitlePrefix ?? "";
  return { view, title: row.title, pageTitle: getPageTitle(prefix, row.title) };
}

/**
 * The template and category an invitation can be drawn with, or null when either was
 * removed from code (questionnaire 07 A3: the page then says it is being repaired).
 */
function drawableTemplate(row: ViewRow): { meta: TemplateMeta; category: AnyCategoryDefinition } | null {
  const category = getCategory(row.categoryCode);
  const meta = row.templateSlug ? getTemplateMeta(row.templateSlug) : undefined;
  if (!category || !meta || meta.categoryCode !== category.code || row.template?.isAvailable === false) {
    logger.warn("Invitation cannot be shown: its template or category is not in the code", {
      invitationId: row.id,
      categoryCode: row.categoryCode,
      templateSlug: row.templateSlug,
    });
    return null;
  }
  return { meta, category };
}

async function invitationView(
  row: ViewRow,
  mode: "public" | "preview",
  status: EffectiveStatus,
  guestCode: string | undefined,
): Promise<PublicInvitationResult> {
  const drawable = drawableTemplate(row);
  if (!drawable) return closed("unavailable", row);
  const { meta, category } = drawable;
  const content = contentOf(row);

  return {
    view: "invitation",
    status,
    categoryCode: row.categoryCode,
    templateSlug: meta.slug,
    slug: row.slug,
    title: row.title,
    content: pickEnabledSections(content) as Record<string, unknown>,
    music: musicOf(row),
    rsvp: { open: isRsvpOpen(row, mode, status, new Date()), maxPax: row.rsvpMaxPax },
    guest: mode === "public" ? await guestOf(row, guestCode) : null,
    og: ogOf(
      getPageTitle(category.ogTitlePrefix, row.title),
      category.getOgDescription(content as CategoryContent),
      await ogImageOf(row, category, meta.slug),
    ),
  };
}

export const publicInvitationService = {
  /** /<slug>: DRAF is 404, NONAKTIF/BERAKHIR only say so (§6). */
  async getPublic(slug: string, guestCode: string | undefined): Promise<PublicInvitationResult> {
    if (getSlugFormatError(slug) !== null) throw notFound();
    const row = await publicInvitationRepository.findBySlug(slug);
    if (!row || row.isDemo) throw notFound();

    const status = getEffectiveStatus(row);
    if (status === "DRAF") throw notFound();
    if (status === "NONAKTIF") return closed("inactive", row);
    if (status === "BERAKHIR") return closed("ended", row);
    return invitationView(row, "public", status, guestCode);
  },

  /** /preview/<token>: the invitation in any status (§6). */
  async getPreview(token: string): Promise<PublicInvitationResult> {
    if (!PREVIEW_TOKEN_PATTERN.test(token)) throw notFound();
    const row = await publicInvitationRepository.findByPreviewToken(token);
    if (!row || row.isDemo) throw notFound();
    return invitationView(row, "preview", getEffectiveStatus(row), undefined);
  },

  /**
   * /demo/<template>: the demo invitation of the template's category, drawn with the
   * template of the URL (questionnaire 07 D1). Inactive templates have a demo too.
   */
  async getDemo(templateSlug: string): Promise<PublicInvitationView> {
    const meta = getTemplateMeta(templateSlug);
    const category = meta ? getCategory(meta.categoryCode) : undefined;
    if (!meta || !category) throw AppError.notFound("Template tidak ditemukan");

    const row = await publicInvitationRepository.findDemo(category.code);
    if (!row) {
      // Created at every API start (fitur 04 rule 23), so this is a setup problem.
      logger.error("Demo invitation missing", { categoryCode: category.code });
      throw AppError.notFound("Template tidak ditemukan");
    }
    const content = contentOf(row);

    return {
      view: "invitation",
      status: getEffectiveStatus(row),
      categoryCode: category.code,
      templateSlug: meta.slug,
      slug: null,
      title: row.title,
      content: pickEnabledSections(content) as Record<string, unknown>,
      music: musicOf(row),
      rsvp: { open: true, maxPax: row.rsvpMaxPax },
      guest: null,
      // Questionnaire 07 C2: the template's own image, so the link reads as a sample.
      og: ogOf(
        getDemoPageTitle(meta.name),
        category.getOgDescription(content as CategoryContent),
        getTemplateAssetUrl(meta.slug, "ogDefault"),
      ),
    };
  },
};
