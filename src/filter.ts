export type BlockWindow = { from: number; to: number };

export type LogFilter = {
  fromBlock: string;
  toBlock: string;
  address?: string[];
  topics?: (string | string[] | null)[];
};

export class FilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FilterError";
  }
}

const BLOCK_DIGITS = /^[0-9]+$/;
const TOPIC_HEX = /^0x[0-9a-fA-F]{2,64}$/;
const ADDRESS_HEX = /^0x[0-9a-fA-F]{40}$/;
const MAX_SPAN = 10_000;

function toBlockNumber(raw: string, label: string): number {
  const text = raw.trim();
  if (!BLOCK_DIGITS.test(text)) {
    throw new FilterError(`${label} must be decimal: ${raw}`);
  }
  const value = Number.parseInt(text, 10);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FilterError(`${label} is out of range: ${raw}`);
  }
  return value;
}

export function parseBlockWindow(input: string): BlockWindow {
  const text = input.trim();
  const cut = text.indexOf("-");
  if (cut < 1 || cut === text.length - 1) {
    throw new FilterError(`window must look like FROM-TO: ${input}`);
  }
  const from = toBlockNumber(text.slice(0, cut), "from block");
  const to = toBlockNumber(text.slice(cut + 1), "to block");
  if (from > to) {
    throw new FilterError(`from block ${from} is ahead of to block ${to}`);
  }
  return { from, to };
}

export function hexBlock(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FilterError(`block number is out of range: ${value}`);
  }
  return `0x${value.toString(16)}`;
}

export function normalizeTopic(input: string): string {
  const text = input.trim();
  if (!TOPIC_HEX.test(text)) {
    throw new FilterError(`topic must be 0x hex of 1 to 32 bytes: ${input}`);
  }
  return `0x${text.slice(2).toLowerCase().padEnd(64, "0")}`;
}

export function normalizeAddress(input: string): string {
  const text = input.trim();
  if (!ADDRESS_HEX.test(text)) {
    throw new FilterError(`address must be 20 bytes of hex: ${input}`);
  }
  return text.toLowerCase();
}

export function buildFilter(
  window: BlockWindow,
  addresses: string[] = [],
  topics: string[] = [],
): LogFilter {
  const span = window.to - window.from;
  if (span >= MAX_SPAN) {
    throw new FilterError(`window spans ${span + 1} blocks, limit is ${MAX_SPAN}`);
  }
  const filter: LogFilter = {
    fromBlock: hexBlock(window.from),
    toBlock: hexBlock(window.to),
  };
  if (addresses.length > 0) {
    filter.address = addresses.map(normalizeAddress);
  }
  if (topics.length > 0) {
    filter.topics = topics.map(normalizeTopic);
  }
  return filter;
}

export function chunkWindow(window: BlockWindow, size: number): BlockWindow[] {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new FilterError(`chunk size must be a positive integer: ${size}`);
  }
  const chunks: BlockWindow[] = [];
  let cursor = window.from;
  while (cursor <= window.to) {
    const end = Math.min(cursor + size - 1, window.to);
    chunks.push({ from: cursor, to: end });
    cursor = end + 1;
  }
  return chunks;
}

export function renderFilter(filter: LogFilter): string {
  const from = Number.parseInt(filter.fromBlock.slice(2), 16);
  const to = Number.parseInt(filter.toBlock.slice(2), 16);
  const topics = filter.topics ? filter.topics.length : 0;
  const addresses = filter.address ? filter.address.length : 0;
  return [
    `range   ${filter.fromBlock} -> ${filter.toBlock}`,
    `span    ${to - from + 1} blocks`,
    `topics  ${topics}`,
    `address ${addresses}`,
    `filter  ${JSON.stringify(filter)}`,
  ].join("\n");
}
