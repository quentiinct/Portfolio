import assert from "node:assert/strict";
import { test } from "node:test";
import { layChain } from "../src/lib/scene/chainPath.ts";

test("the chain passes exactly through every mark, with an even number of links between two", () => {
  const marks = [{ x: 0, y: 0 }, { x: 2.8, y: 0 }, { x: 5.6, y: 0.4 }];
  const nodes = layChain({ x: -4, y: 0.5 }, marks, { x: 8, y: 0 });
  const steps = nodes.flatMap((node, index) => (node.step === null ? [] : [{ ...node, index }]));
  assert.deepEqual(steps.map(({ x, y }) => ({ x, y })), marks);
  assert.deepEqual(steps.map(({ step }) => step), [0, 1, 2]);
  assert.equal((steps[1].index - steps[0].index) % 2, 0);
  assert.equal((steps[2].index - steps[1].index) % 2, 0);
  assert.deepEqual({ x: nodes.at(-1)?.x, y: nodes.at(-1)?.y }, { x: 8, y: 0 });
});
