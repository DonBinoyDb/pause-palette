BEGIN;

ALTER TABLE "Product" ADD COLUMN "productCode" TEXT;

-- Preserve existing receipt codes. Disambiguate any old six-character collisions.
WITH codes AS (
  SELECT "id", 'PP-' || upper(right("id", 6)) AS code,
    row_number() OVER (PARTITION BY upper(right("id", 6)) ORDER BY "id") AS position
  FROM "Product"
)
UPDATE "Product" AS product
SET "productCode" = CASE WHEN codes.position = 1 THEN codes.code ELSE 'PP-' || upper(codes."id") END
FROM codes WHERE product."id" = codes."id";

ALTER TABLE "Product" ALTER COLUMN "productCode" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "productCode" SET DEFAULT
  ('PP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)));
CREATE UNIQUE INDEX "Product_productCode_key" ON "Product"("productCode");
ALTER TABLE "Product" ADD CONSTRAINT "Product_productCode_not_empty" CHECK (length(btrim("productCode")) > 0);

ALTER TABLE "OrderItem" ADD COLUMN "productCode" TEXT;
UPDATE "OrderItem" AS item SET "productCode" = product."productCode"
FROM "Product" AS product WHERE item."productId" = product."id";

COMMIT;
