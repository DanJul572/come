-- CreateEnum
CREATE TYPE "guest_source" AS ENUM ('ADMIN', 'CUSTOMER', 'CSV_ADMIN', 'CSV_CUSTOMER');

-- CreateTable
CREATE TABLE "guests" (
    "id" UUID NOT NULL,
    "invitation_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "code" VARCHAR(8) NOT NULL,
    "sent_at" TIMESTAMPTZ(6),
    "source" "guest_source" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "guests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "guests_invitation_id_created_at_idx" ON "guests"("invitation_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "guests_invitation_id_phone_key" ON "guests"("invitation_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "guests_invitation_id_code_key" ON "guests"("invitation_id", "code");

-- AddForeignKey
ALTER TABLE "guests" ADD CONSTRAINT "guests_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
