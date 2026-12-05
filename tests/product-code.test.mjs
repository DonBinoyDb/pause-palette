import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, crypto: webcrypto, console,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

const codes = load("../src/lib/productCode.ts");
const pricing = load("../src/lib/silhouettePricing.ts");

test("custom codes are normalized; empty input requests an automatic code", () => {
  assert.equal(codes.normalizeProductCode(" summer-2026 "), "SUMMER-2026");
  for (const value of ["", "   ", null, undefined]) assert.equal(codes.normalizeProductCode(value), null);
  for (const value of [42, "BAD CODE", "A".repeat(65)]) assert.throws(() => codes.normalizeProductCode(value));
});

test("automatic codes are non-empty, valid, and distinct", () => {
  const generated = Array.from({ length: 100 }, () => codes.generateProductCode());
  assert.equal(new Set(generated).size, 100);
  for (const code of generated) assert.match(code, /^PP-[A-F0-9]{16}$/);
  assert.equal(codes.getProductCode({ id: "productabcdef" }), "PP-ABCDEF");
  assert.equal(codes.getProductCode({ id: "productabcdef", productCode: "CUSTOM" }), "CUSTOM");
});

function routes(update) {
  return load("../src/app/api/products/[id]/route.ts", {
    "@/lib/productCode": codes,
    "@/lib/silhouettePricing": pricing,
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } },
    "@/lib/prisma": { prisma: { product: {
      findUnique: async () => ({ collectionId: null }),
      update,
    } } },
  });
}

test("clearing a saved code generates a replacement without hiding the product", async () => {
  let saved;
  const route = routes(async ({ data }) => { saved = data; return data; });
  const response = await route.PUT({ json: async () => ({ productCode: " ", price: "3899", isPublished: true }) },
    { params: Promise.resolve({ id: "product" }) });
  assert.equal(response.status, 200);
  assert.match(saved.productCode, /^PP-[A-F0-9]{16}$/);
  assert.equal(saved.isPublished, true);
});

test("admin edits save normalized codes and duplicate codes produce a conflict", async () => {
  const input = { json: async () => ({ productCode: " shirt-01 ", price: "3899" }) };
  const params = { params: Promise.resolve({ id: "product" }) };
  const route = routes(async ({ data }) => data);
  assert.equal((await route.PUT(input, params)).body.productCode, "SHIRT-01");
  const duplicate = routes(async () => { throw { code: "P2002" }; });
  assert.equal((await duplicate.PUT(input, params)).status, 409);
});
