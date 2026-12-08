BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "ProductSilhouetteCategory" (
  "key" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL
);

ALTER TABLE "ProductSilhouetteCategory" ENABLE ROW LEVEL SECURITY;

COMMIT;
