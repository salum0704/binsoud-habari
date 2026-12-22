import test from "node:test";
import assert from "node:assert/strict";
import { createPublicJsonReader } from "../assets/public-json-preview.mjs";

function fakeFetch(routes) {
  const calls = [];
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname.split("/").pop();
    calls.push(path);
    const value = routes[path];
    if (value instanceof Error) return { ok: false, json: async () => { throw value; } };
    return { ok: true, json: async () => structuredClone(value) };
  };
  return { fetchImpl, calls };
}

const manifest = {
  schemaVersion: 1,
  generatedAt: "2026-12-22T08:00:00.000Z",
  source: "sanitized-sample-only",
  counts: { articles: 1, videos: 1 }
};

test("inasoma JSON sahihi na kuhakiki idadi dhidi ya manifest", async () => {
  const { fetchImpl } = fakeFetch({
    "manifest.json": manifest,
    "articles.json": [{ id: "a1", title: "Habari ya mfano" }]
  });
  const reader = createPublicJsonReader({ fetchImpl });
  const result = await reader.load("articles");
  assert.equal(result.rows[0].id, "a1");
  assert.equal(result.schemaVersion, 1);
});

test("inakataa aina ya collection isiyoruhusiwa", async () => {
  const reader = createPublicJsonReader({ fetchImpl: async () => { throw new Error("should not fetch"); } });
  await assert.rejects(reader.load("users"), /Aina ya data/);
});

test("inakataa manifest yenye schema version isiyojulikana", async () => {
  const { fetchImpl } = fakeFetch({
    "manifest.json": { ...manifest, schemaVersion: 9 },
    "articles.json": [{ id: "a1" }]
  });
  const reader = createPublicJsonReader({ fetchImpl });
  await assert.rejects(reader.load("articles"), /Manifest/);
});

test("inakataa idadi isiyolingana na manifest", async () => {
  const { fetchImpl } = fakeFetch({
    "manifest.json": manifest,
    "articles.json": []
  });
  const reader = createPublicJsonReader({ fetchImpl });
  await assert.rejects(reader.load("articles"), /hailingani/);
});

test("inakataa duplicate IDs", async () => {
  const { fetchImpl } = fakeFetch({
    "manifest.json": { ...manifest, counts: { ...manifest.counts, articles: 2 } },
    "articles.json": [{ id: "same" }, { id: "same" }]
  });
  const reader = createPublicJsonReader({ fetchImpl });
  await assert.rejects(reader.load("articles"), /ID inayojirudia/);
});

test("hutumia nakala ya mwisho iliyothibitishwa ikiwa refresh inashindwa", async () => {
  let fail = false;
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname.split("/").pop();
    if (fail) return { ok: false, json: async () => ({}) };
    const value = path === "manifest.json" ? manifest : [{ id: "a1", title: "Habari ya mfano" }];
    return { ok: true, json: async () => structuredClone(value) };
  };
  const reader = createPublicJsonReader({ fetchImpl });
  const first = await reader.load("articles");
  fail = true;
  const fallback = await reader.load("articles");
  assert.equal(fallback, first);
  assert.equal(fallback.rows[0].id, "a1");
});

test("inaunganisha maombi yanayoendelea ya collection moja", async () => {
  let calls = 0;
  const { fetchImpl } = fakeFetch({
    "manifest.json": manifest,
    "articles.json": [{ id: "a1" }]
  });
  const countedFetch = async (...args) => { calls++; return fetchImpl(...args); };
  const reader = createPublicJsonReader({ fetchImpl: countedFetch });
  const [one, two] = await Promise.all([reader.load("articles"), reader.load("articles")]);
  assert.equal(one, two);
  assert.equal(calls, 2);
});

test("inatatua baseUrl ya JSON kulingana na eneo la module", async () => {
  const seen = [];
  const { fetchImpl } = fakeFetch({
    "manifest.json": manifest,
    "articles.json": [{ id: "a1" }]
  });
  const reader = createPublicJsonReader({
    baseUrl: "../preview-data/",
    fetchImpl: async (url, options) => {
      seen.push(new URL(url).pathname);
      return fetchImpl(url, options);
    }
  });
  await reader.load("articles");
  assert.ok(seen.every(path => path.includes("/preview-data/")));
});
