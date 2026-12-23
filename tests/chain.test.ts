import assert from "node:assert/strict";
import { test } from "node:test";
import { isTargetReached, linkStatuses, toggleFix } from "../src/lib/chain.ts";

test("without a fix every link is exploited and the target falls", () => {
  assert.deepEqual(linkStatuses(4, null), ["exploited", "exploited", "exploited", "exploited"]);
  assert.equal(isTargetReached(null), true);
});

test("fixing a link protects everything after it, not what came before", () => {
  assert.deepEqual(linkStatuses(4, 1), ["exploited", "fixed", "unreachable", "unreachable"]);
  assert.equal(isTargetReached(1), false);
});

test("fixing the first link stops the attack at the door", () => {
  assert.deepEqual(linkStatuses(3, 0), ["fixed", "unreachable", "unreachable"]);
});

test("toggling the fixed link removes the fix, another link moves it", () => {
  assert.equal(toggleFix(null, 2), 2);
  assert.equal(toggleFix(2, 2), null);
  assert.equal(toggleFix(2, 0), 0);
});
