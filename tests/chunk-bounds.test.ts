import test from "node:test";
import assert from "node:assert/strict";

import { chunkWindow } from "../src/filter.ts";

test("keeps a single chunk when size exceeds the window", () => {
  assert.deepEqual(chunkWindow({ from: 7, to: 9 }, 100), [{ from: 7, to: 9 }]);
});

test("divides a window with no remainder", () => {
  assert.deepEqual(chunkWindow({ from: 0, to: 9 }, 5), [
    { from: 0, to: 4 },
    { from: 5, to: 9 },
  ]);
});

test("returns one range for a single-block window", () => {
  assert.deepEqual(chunkWindow({ from: 42, to: 42 }, 1), [{ from: 42, to: 42 }]);
});
