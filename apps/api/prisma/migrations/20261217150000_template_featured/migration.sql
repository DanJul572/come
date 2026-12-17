-- Fitur 18 (docs/features/18-katalog-gaya.md rules 6–9): templates shown on the landing page.

-- AlterTable: no template is featured at first; the landing page then shows the first 8 (rule 9).
ALTER TABLE "templates" ADD COLUMN "is_featured" BOOLEAN NOT NULL DEFAULT false;

-- A template removed from code cannot be featured (rule 7). The limit of 8 is checked by the service.
ALTER TABLE "templates" ADD CONSTRAINT "templates_featured_available_check" CHECK (NOT "is_featured" OR "is_available");
