BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE "Collection" ADD COLUMN "detailDescription" TEXT;

UPDATE "Collection"
SET "detailDescription" = "description"
WHERE "description" IS NOT NULL;

COMMIT;
