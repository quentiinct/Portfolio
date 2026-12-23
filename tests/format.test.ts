import assert from "node:assert/strict";
import { test } from "node:test";
import { format } from "../src/lib/format.ts";

test("fills every placeholder", () => {
  assert.equal(format("Pin {pin} set, {left} left", { pin: 3, left: 2 }), "Pin 3 set, 2 left");
});

test("leaves plain text alone", () => {
  assert.equal(format("Nothing here", {}), "Nothing here");
});

test("refuses to show a raw placeholder", () => {
  assert.throws(() => format("Pin {pin}", {}), /Missing value for \{pin\}/);
});
