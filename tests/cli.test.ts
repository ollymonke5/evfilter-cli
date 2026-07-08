import test from "node:test";
import assert from "node:assert/strict";

import { UsageError, parseArgs, run } from "../src/cli.ts";

function capture(argv: string[]): { code: number; lines: string[] } {
  const lines: string[] = [];
  const code = run(argv, (line) => lines.push(line));
  return { code, lines };
}

test("parses window, topics and chunk", () => {
  const options = parseArgs(["18000000-18001000", "--topic", "0xdd", "--chunk", "500"]);
  assert.equal(options.window, "18000000-18001000");
  assert.deepEqual(options.topics, ["0xdd"]);
  assert.equal(options.chunk, 500);
});

test("collects repeated address flags", () => {
  const options = parseArgs(["1-2", "--address", `0x${"a".repeat(40)}`, "--address", `0x${"b".repeat(40)}`]);
  assert.equal(options.addresses.length, 2);
});

test("rejects unknown flags and missing windows", () => {
  assert.throws(() => parseArgs(["1-2", "--wat"]), UsageError);
  assert.throws(() => parseArgs(["--json"]), UsageError);
});

test("prints help and exits cleanly", () => {
  const { code, lines } = capture(["--help"]);
  assert.equal(code, 0);
  assert.ok(lines.join("\n").startsWith("usage: evfilter"));
});

test("prints a rendered filter", () => {
  const { code, lines } = capture(["16-31", "--topic", "0xdd"]);
  assert.equal(code, 0);
  assert.ok(lines.join("\n").includes("range   0x10 -> 0x1f"));
});

test("prints one json filter per chunk", () => {
  const { code, lines } = capture(["16-20", "--chunk", "2", "--json"]);
  assert.equal(code, 0);
  assert.equal(lines.length, 3);
  assert.deepEqual(JSON.parse(lines[0]), { fromBlock: "0x10", toBlock: "0x11" });
});

test("maps failures to exit codes", () => {
  assert.equal(capture(["16-31", "--topic", "nope"]).code, 3);
  assert.equal(capture([]).code, 2);
});
