-- CreateTable
CREATE TABLE "music" (
    "id" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "music_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "invitations_music_id_idx" ON "invitations"("music_id");

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_music_id_fkey" FOREIGN KEY ("music_id") REFERENCES "music"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
