-- CreateTable
CREATE TABLE "portal_lockouts" (
    "invitation_id" UUID NOT NULL,
    "ip" VARCHAR(45) NOT NULL,
    "failed_count" SMALLINT NOT NULL,
    "last_failed_at" TIMESTAMPTZ(6) NOT NULL,
    "locked_until" TIMESTAMPTZ(6),

    CONSTRAINT "portal_lockouts_pkey" PRIMARY KEY ("invitation_id","ip")
);

-- CreateIndex
CREATE INDEX "portal_lockouts_last_failed_at_idx" ON "portal_lockouts"("last_failed_at");

-- AddForeignKey
ALTER TABLE "portal_lockouts" ADD CONSTRAINT "portal_lockouts_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
