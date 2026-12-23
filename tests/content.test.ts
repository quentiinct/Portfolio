import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "../src/content/en.ts";
import { fr } from "../src/content/fr.ts";
import { LINKS, WRITEUP_LINKS } from "../src/content/links.ts";

type Shape = string | Shape[] | { [key: string]: Shape };

/** Keeps the structure and drops the words, so two languages can be compared. */
function shapeOf(value: unknown): Shape {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)]));
  }
  return typeof value;
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

test("both languages have exactly the same structure", () => {
  assert.deepEqual(shapeOf(en), shapeOf(fr));
});

test("both languages describe the same write-ups and sections", () => {
  const ids = (content: typeof fr) => ({
    chains: content.writeups.chains.map((chain) => [chain.id, chain.links.length]),
    anchors: content.nav.items.map((item) => item.href),
  });
  assert.deepEqual(ids(en), ids(fr));
});

test("every linked write-up is told as a chain", () => {
  assert.deepEqual(fr.writeups.chains.map((chain) => chain.id).sort(), Object.keys(WRITEUP_LINKS).sort());
});

test("both languages fill in the same placeholders", () => {
  const placeholders = (content: typeof fr) => strings(content).map((text) => (text.match(/\{\w+\}/g) ?? []).sort());
  assert.deepEqual(placeholders(en), placeholders(fr));
});

test("no text is empty or left as a placeholder", () => {
  for (const text of [...strings(fr), ...strings(en)]) {
    assert.ok(text.trim().length > 0);
    assert.doesNotMatch(text, /todo|lorem|xxx/i);
  }
});

test("French punctuation never starts a line", () => {
  for (const text of strings(fr)) assert.doesNotMatch(text, / [:;?!]/);
});

test("every outgoing link uses https", () => {
  for (const url of [...Object.values(LINKS), ...Object.values(WRITEUP_LINKS)]) {
    assert.equal(new URL(url).protocol, "https:");
  }
});

test("search descriptions fit in a result snippet", () => {
  for (const { meta } of [fr, en]) assert.ok(meta.description.length <= 165, `${meta.description.length} characters`);
});
