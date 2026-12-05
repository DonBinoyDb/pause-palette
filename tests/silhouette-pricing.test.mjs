import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadModule(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, console,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

const pricing = loadModule("../src/lib/silhouettePricing.ts");
const fits = [{ name: "Cuban Collar", price: 4299.50 }, { name: "Original" }];

test("uses the full silhouette price, including decimal prices", () => {
  assert.equal(pricing.getSilhouettePrice(3899, fits, "Cuban Collar"), 4299.50);
});

test("matches stored names regardless of case and surrounding spaces", () => {
  assert.equal(pricing.getSilhouettePrice(3899, fits, " cuban collar "), 4299.50);
});

test("legacy, unset, and unknown silhouettes retain the product price", () => {
  for (const name of ["Original", "Unknown", null]) {
    assert.equal(pricing.getSilhouettePrice(3899, fits, name), 3899);
  }
  assert.equal(pricing.getSilhouettePrice(3899, null, "Original"), 3899);
});

test("zero is an explicit price; invalid overrides fall back and fail validation", () => {
  assert.equal(pricing.getSilhouettePrice(3899, [{ name: "Sample", price: 0 }], "Sample"), 0);
  for (const price of [-1, NaN, Infinity, "4200"]) {
    const invalid = [{ name: "Sample", price }];
    assert.equal(pricing.getSilhouettePrice(3899, invalid, "Sample"), 3899);
    assert.equal(pricing.hasInvalidSilhouettePrice(invalid), true);
  }
  assert.equal(pricing.hasInvalidSilhouettePrice(fits), false);
});

test("reloading a cart resolves its silhouette price from the stored product", async () => {
  let selection;
  const route = loadModule("../src/app/api/cart/route.ts", {
    "@/lib/silhouettePricing": pricing,
    "next/server": { NextResponse: { json: (value) => value } },
    "next-auth/next": { getServerSession: async () => ({ user: { email: "test@example.com" } }) },
    "@/lib/prisma": { prisma: {
      user: { findUnique: async () => ({ id: "user" }) },
      cartItem: { findMany: async (query) => {
        selection = query.include.product.select;
        return [{ productId: "product", size: "M", silhouette: "Cuban Collar:::Sage", quantity: 2,
          product: { name: "Shirt", price: 3899, fits, images: ["shirt.jpg"], colors: [], isOutOfStock: false } }];
      } },
    } },
  });
  const [item] = await route.GET();
  assert.equal(selection.fits, true);
  assert.equal(item.price, 4299.50);
  assert.equal(item.price * item.quantity, 8599);
  assert.equal(item.silhouette, "Cuban Collar");
  assert.equal(item.color, "Sage");
});
