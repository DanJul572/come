-- Fitur 15 (docs/features/15-konten-customer.md): the customer edits content in the portal.

-- CreateEnum
CREATE TYPE "edit_channel" AS ENUM ('ADMIN', 'PORTAL');

-- AlterTable: who saved content or settings last (rule 4).
ALTER TABLE "invitations" ADD COLUMN "updated_via" "edit_channel" NOT NULL DEFAULT 'ADMIN';

-- AlterTable: uploads from the portal, counted for the quota (rule 6).
ALTER TABLE "media" ADD COLUMN "uploaded_via" "edit_channel" NOT NULL DEFAULT 'ADMIN';
