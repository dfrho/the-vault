-- File bytes move from Postgres to Vercel Blob. Existing inline files are
-- dropped (no production data exists yet).
DELETE FROM "Attachment";
ALTER TABLE "Attachment" DROP COLUMN "data";
ALTER TABLE "Attachment" ADD COLUMN "pathname" TEXT NOT NULL;
CREATE UNIQUE INDEX "Attachment_pathname_key" ON "Attachment"("pathname");
