import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, console, URL, Error,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

const library = load("../src/lib/silhouetteLibrary.ts");
const fit = {
  name: "Cuban Collar", iconUrl: "badge.webp", image: "cut.webp",
  fitGuideImage: "guide.webp", description: "Relaxed collar", fitGuideDescription: "Regular fit",
  price: 4200, category: "Men",
};

test("reusing a silhouette retains every field and keeps product edits independent", () => {
  const [entry] = library.collectPublishedSilhouettes([{ name: "Product A", fits: [fit] }]);
  assert.equal(JSON.stringify(entry.silhouette), JSON.stringify({
    name: fit.name, iconUrl: fit.iconUrl, image: fit.image, description: fit.description,
    fitGuideDescription: fit.fitGuideDescription, fitGuideImage: fit.fitGuideImage,
    category: fit.category, price: fit.price,
  }));
  entry.silhouette.price = 4800;
  entry.silhouette.iconUrl = "another-badge.webp";
  assert.equal(fit.price, 4200);
  assert.equal(fit.iconUrl, "badge.webp");
});

test("identical reused silhouettes appear once, while different versions remain available", () => {
  const entries = library.collectPublishedSilhouettes([
    { name: "Product B", fits: [{ ...fit }] },
    { name: "Product A", fits: [fit, { ...fit, price: 4500 }, { ...fit, image: "other-cut.webp" }] },
  ]);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].sourceProductName, "Product B");
});

test("legacy fits with no price remain reusable and malformed entries are skipped", () => {
  const entries = library.collectPublishedSilhouettes([
    { name: "Empty", fits: null },
    { name: "Legacy", fits: [null, {}, { name: " " }, { name: "Original" }] },
  ]);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].silhouette.name, "Original");
  assert.equal(entries[0].silhouette.price, undefined);
});

test("publishing a product makes its silhouettes available on the next request", async () => {
  const products = [{ id: "a", name: "Product A", fits: [fit], isPublished: false }];
  let query;
  const route = load("../src/app/api/silhouettes/route.ts", {
    "@/lib/authHelpers": { requireAdmin: async () => ({ id: "admin" }) },
    "@/lib/silhouetteLibrary": library,
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } },
    "@/lib/prisma": { prisma: { product: { findMany: async (args) => {
      query = args;
      return products.filter((product) => product.isPublished === args.where.isPublished && product.id !== args.where.id?.not);
    } } } },
  });
  const request = { url: "http://localhost/api/silhouettes" };
  assert.equal((await route.GET(request)).body.length, 0);
  products[0].isPublished = true;
  assert.equal((await route.GET(request)).body.length, 1);
  assert.equal(query.where.isPublished, true);
  assert.equal(JSON.stringify(query.select), JSON.stringify({ name: true, fits: true }));
  assert.equal((await route.GET({ url: `${request.url}?excludeProductId=a` })).body.length, 0);
});

test("only admins can retrieve reusable silhouettes", async () => {
  const route = load("../src/app/api/silhouettes/route.ts", {
    "@/lib/authHelpers": { requireAdmin: async () => { throw new Error("FORBIDDEN"); } },
    "@/lib/silhouetteLibrary": library,
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } },
    "@/lib/prisma": { prisma: { product: { findMany: () => { throw new Error("Must not query products"); } } } },
  });
  assert.equal((await route.GET({ url: "http://localhost/api/silhouettes" })).status, 403);
});
