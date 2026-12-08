-- CreateEnum
CREATE TYPE "invitation_status" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "invitations" (
    "id" UUID NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "category_code" VARCHAR(50) NOT NULL,
    "template_slug" VARCHAR(50),
    "slug" VARCHAR(50),
    "title" VARCHAR(200) NOT NULL DEFAULT '',
    "event_date" DATE,
    "content" JSONB NOT NULL,
    "status" "invitation_status" NOT NULL DEFAULT 'DRAFT',
    "ends_at" TIMESTAMPTZ(6),
    "activated_at" TIMESTAMPTZ(6),
    "rsvp_deadline" TIMESTAMPTZ(6),
    "rsvp_max_pax" SMALLINT NOT NULL DEFAULT 2,
    "music_id" UUID,
    "music_enabled" BOOLEAN NOT NULL DEFAULT false,
    "wa_message" TEXT,
    "customer_name" VARCHAR(100),
    "customer_phone" VARCHAR(20),
    "preview_token" VARCHAR(32),
    "portal_token" VARCHAR(32),
    "portal_pin_encrypted" VARCHAR(100),
    "portal_pin_version" INTEGER NOT NULL DEFAULT 1,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invitations_slug_key" ON "invitations"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_preview_token_key" ON "invitations"("preview_token");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_portal_token_key" ON "invitations"("portal_token");

-- CreateIndex
CREATE INDEX "invitations_category_code_idx" ON "invitations"("category_code");

-- CreateIndex
CREATE INDEX "invitations_template_slug_idx" ON "invitations"("template_slug");

-- CreateIndex
CREATE INDEX "invitations_status_ends_at_idx" ON "invitations"("status", "ends_at");

-- CreateIndex
CREATE INDEX "invitations_created_at_idx" ON "invitations"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_one_demo_per_category" ON "invitations"("category_code") WHERE ("is_demo" = true);

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_template_slug_fkey" FOREIGN KEY ("template_slug") REFERENCES "templates"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Business rules that must hold whatever code writes the row (Prisma cannot declare CHECKs),
-- docs/02-model-data.md §2.5 and docs/features/04-undangan.md §5:
-- a real invitation always has a slug, a template and a preview link (only the demo has none),
-- an ACTIVE invitation always has an end date, and an RSVP allows 1–20 people.
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_non_demo_required_check"
  CHECK ("is_demo" OR ("slug" IS NOT NULL AND "template_slug" IS NOT NULL AND "preview_token" IS NOT NULL));
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_active_ends_at_check"
  CHECK ("status" <> 'ACTIVE' OR "ends_at" IS NOT NULL);
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_rsvp_max_pax_check"
  CHECK ("rsvp_max_pax" BETWEEN 1 AND 20);
