import assert from "node:assert/strict";
import { test } from "node:test";
import { createTurns } from "../src/lib/turns.ts";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function scene(name: string, distance: number, log: string[], outcome: () => Promise<void> = async () => undefined) {
  return {
    distance: () => distance,
    prepare: () => {
      log.push(name);
      return outcome();
    },
  };
}

test("prepares the nearest scene first, whatever the order they asked in", async () => {
  const log: string[] = [];
  const turns = createTurns(async () => undefined);
  turns.take(scene("far", 3000, log));
  turns.take(scene("on screen", 0, log));
  turns.take(scene("next", 400, log));
  await settle();
  assert.deepEqual(log, ["on screen", "next", "far"]);
});

test("prepares one scene at a time", async () => {
  const log: string[] = [];
  const turns = createTurns(async () => undefined);
  let finish = () => undefined as void;
  turns.take(scene("first", 0, log, () => new Promise((resolve) => (finish = resolve))));
  turns.take(scene("second", 0, log));
  await settle();
  assert.deepEqual(log, ["first"]);
  finish();
  await settle();
  assert.deepEqual(log, ["first", "second"]);
});

test("goes on when a scene fails", async () => {
  const log: string[] = [];
  const turns = createTurns(async () => undefined);
  turns.take(scene("broken", 0, log, () => Promise.reject(new Error("no WebGL"))));
  turns.take(scene("next", 100, log));
  await settle();
  assert.deepEqual(log, ["broken", "next"]);
});

test("rests before a scene nobody is waiting for, not before one on screen", async () => {
  const log: string[] = [];
  const turns = createTurns(async () => {
    log.push("rest");
  });
  turns.take(scene("a", 0, log));
  turns.take(scene("b", 0, log));
  turns.take(scene("c", 900, log));
  await settle();
  assert.deepEqual(log, ["a", "b", "rest", "c"]);
});

test("forgets a scene that left before its turn", async () => {
  const log: string[] = [];
  const turns = createTurns(async () => undefined);
  turns.take(scene("kept", 0, log));
  const leave = turns.take(scene("gone", 100, log));
  leave();
  await settle();
  assert.deepEqual(log, ["kept"]);
});
