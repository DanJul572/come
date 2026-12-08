-- CreateTable
CREATE TABLE "category_settings" (
    "category_code" VARCHAR(50) NOT NULL,
    "default_wa_message" TEXT NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "category_settings_pkey" PRIMARY KEY ("category_code")
);

-- AddForeignKey
ALTER TABLE "category_settings" ADD CONSTRAINT "category_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
