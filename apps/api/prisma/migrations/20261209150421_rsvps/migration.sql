-- CreateEnum
CREATE TYPE "rsvp_attendance" AS ENUM ('HADIR', 'TIDAK_HADIR', 'RAGU');

-- CreateTable
CREATE TABLE "rsvps" (
    "id" UUID NOT NULL,
    "invitation_id" UUID NOT NULL,
    "guest_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "attendance" "rsvp_attendance" NOT NULL,
    "pax" SMALLINT NOT NULL,
    "responded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "rsvps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rsvps_guest_id_key" ON "rsvps"("guest_id");

-- CreateIndex
CREATE INDEX "rsvps_invitation_id_responded_at_idx" ON "rsvps"("invitation_id", "responded_at");

-- AddForeignKey
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "guests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- docs/features/09-rsvp.md rule 1: TIDAK_HADIR is always 0 people, HADIR/RAGU 1–20
-- (rsvp_max_pax is at most 20; the service checks the invitation's own maximum).
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_pax_check" CHECK (
  ("attendance" = 'TIDAK_HADIR' AND "pax" = 0) OR ("attendance" <> 'TIDAK_HADIR' AND "pax" BETWEEN 1 AND 20)
);
