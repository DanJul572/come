-- CreateTable
CREATE TABLE "templates" (
    "slug" VARCHAR(50) NOT NULL,
    "category_code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "price" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "templates_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "templates_category_code_idx" ON "templates"("category_code");

-- Business rules that must hold whatever code writes the row (Prisma cannot declare CHECKs),
-- docs/features/03-template.md §5.8–5.9: the price is never negative, an active template
-- always has a price, and a template removed from code is never active.
ALTER TABLE "templates" ADD CONSTRAINT "templates_price_check" CHECK ("price" >= 0);
ALTER TABLE "templates" ADD CONSTRAINT "templates_active_price_check" CHECK (NOT "is_active" OR "price" > 0);
ALTER TABLE "templates" ADD CONSTRAINT "templates_active_available_check" CHECK (NOT "is_active" OR "is_available");
