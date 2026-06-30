import test from "node:test";
import assert from "node:assert/strict";

import {
  FilterError,
  buildFilter,
  chunkWindow,
  hexBlock,
  normalizeAddress,
  normalizeTopic,
  parseBlockWindow,
  renderFilter,
} from "../src/filter.ts";

test("parses a decimal block window", () => {
  assert.deepEqual(parseBlockWindow("18000000-18001000"), { from: 18000000, to: 18001000 });
});

test("rejects inverted and malformed windows", () => {
  assert.throws(() => parseBlockWindow("200-100"), FilterError);
  assert.throws(() => parseBlockWindow("18000000"), FilterError);
  assert.throws(() => parseBlockWindow("0x10-0x20"), FilterError);
});

test("pads topic prefixes to 32 bytes", () => {
  const topic = normalizeTopic("0xDD");
  assert.equal(topic.length, 66);
  assert.ok(topic.startsWith("0xdd"));
  assert.ok(topic.endsWith("0".repeat(62)));
});

test("rejects topics wider than 32 bytes", () => {
  assert.throws(() => normalizeTopic(`0x${"a".repeat(66)}`), FilterError);
});

test("lowercases addresses", () => {
  assert.equal(
    normalizeAddress("0xABCDEF0123456789abcdef0123456789ABCDEF01"),
    "0xabcdef0123456789abcdef0123456789abcdef01",
  );
});

test("builds a filter with topics and addresses", () => {
  const filter = buildFilter(
    parseBlockWindow("100-200"),
    ["0xABCDEF0123456789abcdef0123456789ABCDEF01"],
    ["0xdd"],
  );
  assert.equal(filter.fromBlock, "0x64");
  assert.equal(filter.toBlock, "0xc8");
  assert.equal(filter.address?.length, 1);
  assert.equal(filter.topics?.length, 1);
});

test("omits empty topic and address lists", () => {
  const filter = buildFilter(parseBlockWindow("1-2"));
  assert.equal("address" in filter, false);
  assert.equal("topics" in filter, false);
});

test("rejects windows wider than the node limit", () => {
  assert.throws(() => buildFilter({ from: 0, to: 20000 }), FilterError);
});

test("chunks a window into aligned ranges", () => {
  assert.deepEqual(chunkWindow({ from: 10, to: 25 }, 5), [
    { from: 10, to: 14 },
    { from: 15, to: 19 },
    { from: 20, to: 24 },
    { from: 25, to: 25 },
  ]);
  assert.throws(() => chunkWindow({ from: 1, to: 9 }, 0), FilterError);
});

test("renders hex blocks and a summary block", () => {
  assert.equal(hexBlock(255), "0xff");
  const text = renderFilter(buildFilter({ from: 16, to: 31 }, [], ["0xdd"]));
  assert.ok(text.includes("span    16 blocks"));
  assert.ok(text.includes('"fromBlock":"0x10"'));
});
