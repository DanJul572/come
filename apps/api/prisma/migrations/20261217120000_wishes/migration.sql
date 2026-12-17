-- Fitur 17 (docs/features/17-ucapan.md): wishes from the guests.

-- CreateTable
CREATE TABLE "wishes" (
    "id" UUID NOT NULL,
    "invitation_id" UUID NOT NULL,
    "guest_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "sent_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "wishes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wishes_guest_id_key" ON "wishes"("guest_id");

-- CreateIndex
CREATE INDEX "wishes_invitation_id_is_hidden_sent_at_id_idx" ON "wishes"("invitation_id", "is_hidden", "sent_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "wishes_invitation_id_sent_at_id_idx" ON "wishes"("invitation_id", "sent_at" DESC, "id" DESC);

-- AddForeignKey
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "guests"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Rule 4: the tidied text is 1–500 characters (the service checks it first).
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_message_length_check" CHECK (char_length("message") BETWEEN 1 AND 500);

-- Rule 3: every invitation gets the new section, because validateContent refuses content
-- without it. Idempotent: an invitation that already has it is left alone.
-- An invitation already shared (stored status ACTIVE or INACTIVE, which includes the
-- effectively ended ones) gets it switched off, so its page does not change. A draft and
-- the demo invitations get it on, with the example intro of WISH_INTRO_EXAMPLE.
UPDATE "invitations"
SET "content" = jsonb_set(
  "content",
  '{ucapan}',
  CASE
    WHEN "is_demo" OR "status" = 'DRAFT'
      THEN '{"enabled": true, "data": {"teksPengantar": "Kirimkan doa dan ucapan terbaik untuk kami."}}'::jsonb
    ELSE '{"enabled": false, "data": {"teksPengantar": ""}}'::jsonb
  END
)
WHERE jsonb_typeof("content") = 'object' AND NOT ("content" ? 'ucapan');
