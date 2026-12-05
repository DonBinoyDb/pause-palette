import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, console, URL,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

const slots = load("../src/lib/lookbookSlots.ts");
const photo = (id, orderIndex, isPublished = true) => ({ id, orderIndex, isPublished,
  imageUrl: `${id}.jpg`, title: id, createdAt: "2026-12-01T00:00:00Z" });

function routes(items) {
  const prisma = { lookbookItem: {
    findMany: async () => items,
    findUnique: async ({ where }) => items.find((item) => item.id === where.id),
    update: async ({ where, data }) => {
      const item = items.find((item) => item.id === where.id);
      Object.assign(item, data);
      return item;
    },
    create: async ({ data }) => {
      const item = { ...data, id: `created-${items.length}`, createdAt: new Date().toISOString() };
      items.push(item);
      return item;
    },
  } };
  prisma.$transaction = async (callback) => callback(prisma);
  const dependencies = { "@/lib/prisma": { prisma }, "@/lib/lookbookSlots": slots,
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } } };
  return { collection: load("../src/app/api/lookbook/route.ts", dependencies),
    item: load("../src/app/api/lookbook/[id]/route.ts", dependencies) };
}

test("deleted slots remain empty and later sets keep their original positions", () => {
  const sets = slots.groupLookbookSlots([photo("top-left", 0), photo("wide", 3), photo("next", 5)]);
  assert.equal(sets[0].slots[1], null);
  assert.equal(sets[0].slots[3].id, "wide");
  assert.equal(sets[1].slots[0].id, "next");
});

test("hiding a photo does not shift a public photo into a different slot", () => {
  const positioned = slots.positionLookbookItems([photo("hidden", 0, false), photo("wide", 3), photo("right", 4)]);
  const visible = positioned.filter((item) => item.isPublished).map(({ position, ...item }) => ({ ...item, orderIndex: position }));
  const [set] = slots.groupLookbookSlots(visible);
  assert.equal(set.slots[0], null);
  assert.equal(set.slots[3].id, "wide");
  assert.equal(set.slots[4].id, "right");
});

test("editing and reloading changes only the requested photo, retaining its set and slot", async () => {
  const items = [photo("first", 0), photo("wide", 3), photo("second-set", 5)];
  const api = routes(items);
  const params = { params: Promise.resolve({ id: "wide" }) };
  const before = await api.item.GET({}, params);
  assert.equal(before.body.slotNumber, 4);
  const saved = await api.item.PUT({ json: async () => ({ imageUrl: "edited.jpg", title: "Edited", orderIndex: 0, isPublished: true }) }, params);
  assert.equal(saved.status, 200);
  const reloaded = await api.collection.GET();
  const sets = slots.groupLookbookSlots(reloaded.body);
  assert.equal(sets[0].slots[3].imageUrl, "edited.jpg");
  assert.equal(sets[0].slots[0].imageUrl, "first.jpg");
  assert.equal(sets[1].slots[0].imageUrl, "second-set.jpg");
  assert.equal(items[1].orderIndex, 3);
});

test("partial sets honor supplied slot numbers and new sets start on a five-slot boundary", async () => {
  const items = [photo("old", 0)];
  const api = routes(items);
  const response = await api.collection.POST({ json: async () => ({ items: [
    { imageUrl: "wide.jpg", slotIndex: 3 }, { imageUrl: "right.jpg", slotIndex: 4 },
  ] }) });
  assert.equal(response.status, 200);
  assert.equal(response.body[0].orderIndex, 8);
  assert.equal(response.body[1].orderIndex, 9);
  const sets = slots.groupLookbookSlots(items);
  assert.equal(sets[1].slots[0], null);
  assert.equal(sets[1].slots[3].imageUrl, "wide.jpg");
});

test("duplicate or invalid slot numbers are rejected", async () => {
  const api = routes([]);
  for (const indices of [[3, 3], [5], [-1], [1.5]]) {
    const response = await api.collection.POST({ json: async () => ({ items: indices.map((slotIndex) => ({ imageUrl: "photo.jpg", slotIndex })) }) });
    assert.equal(response.status, 400);
  }
});

test("legacy tied positions stay stable when a photo's image and caption change", () => {
  const items = [photo("a", 0), photo("b", 0), photo("c", 1)];
  const original = slots.positionLookbookItems(items).map(({ id, position }) => ({ id, position }));
  items[1].title = "A different caption";
  items[1].imageUrl = "replacement.jpg";
  const edited = slots.positionLookbookItems(items).map(({ id, position }) => ({ id, position }));
  assert.equal(JSON.stringify(edited), JSON.stringify(original));
});
