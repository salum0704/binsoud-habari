import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../json-preview.html", import.meta.url), "utf8");

test("ukurasa wa preview unaweka wazi kuwa ni wa majaribio tu", () => {
  assert.match(html, /UKURASA WA MAJARIBIO TU/);
  assert.match(html, /data ya mfano, si habari halisi/);
  assert.match(html, /hauunganishwi na Firestore/);
});

test("ukurasa unaingiza reader sahihi na njia ya JSON inayolingana na eneo la module", () => {
  assert.match(html, /from ["']\.\/assets\/public-json-preview\.mjs["']/);
  assert.match(html, /baseUrl:\s*["']\.\.\/preview-data\/["']/);
});

test("ukurasa unasoma na kuonyesha articles pamoja na videos", () => {
  assert.match(html, /reader\.load\(["']articles["']\)/);
  assert.match(html, /reader\.load\(["']videos["']\)/);
  assert.match(html, /render\(["']articles["']/);
  assert.match(html, /render\(["']videos["']/);
  assert.match(html, /getElementById\(["']status["']\)/);
});

test("ukurasa wa majaribio hauingizi Firebase au kubadilisha data", () => {
  assert.doesNotMatch(html, /(?:import\\s+[^;]*(?:firebase|firestore)|from\\s+["\x27](?:firebase|firebase-admin)|\\b(?:setDoc|addDoc|updateDoc|deleteDoc)\\s*\\()/i);
});
