import {
  FilterError,
  buildFilter,
  chunkWindow,
  hexBlock,
  parseBlockWindow,
  renderFilter,
} from "./filter.ts";
import type { LogFilter } from "./filter.ts";

export type Options = {
  window: string;
  topics: string[];
  addresses: string[];
  chunk: number | null;
  json: boolean;
};

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

const USAGE = [
  "usage: evfilter <from>-<to> [options]",
  "",
  "options:",
  "  --topic <hex>    event topic prefix, repeatable, padded to 32 bytes",
  "  --address <hex>  emitter address, repeatable",
  "  --chunk <n>      split the window into ranges of n blocks",
  "  --json           print only the filter object",
  "  -h, --help       print this text",
].join("\n");

export function parseArgs(argv: string[]): Options {
  const options: Options = { window: "", topics: [], addresses: [], chunk: null, json: false };
  let index = 0;
  while (index < argv.length) {
    const arg = argv[index];
    if (arg === "--json") {
      options.json = true;
      index += 1;
      continue;
    }
    if (arg === "--topic" || arg === "--address" || arg === "--chunk") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new UsageError(`${arg} needs a value`);
      }
      if (arg === "--topic") {
        options.topics.push(value);
      } else if (arg === "--address") {
        options.addresses.push(value);
      } else {
        const size = Number.parseInt(value, 10);
        if (!Number.isSafeInteger(size) || size < 1) {
          throw new UsageError(`--chunk needs a positive integer: ${value}`);
        }
        options.chunk = size;
      }
      index += 2;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new UsageError(`unknown option: ${arg}`);
    }
    if (options.window !== "") {
      throw new UsageError(`unexpected argument: ${arg}`);
    }
    options.window = arg;
    index += 1;
  }
  if (options.window === "") {
    throw new UsageError("a block window is required");
  }
  return options;
}

export function run(argv: string[], out: (line: string) => void): number {
  if (argv.includes("-h") || argv.includes("--help")) {
    out(USAGE);
    return 0;
  }
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      out(error.message);
      return 2;
    }
    throw error;
  }
  try {
    const window = parseBlockWindow(options.window);
    if (options.chunk !== null) {
      const parts = chunkWindow(window, options.chunk);
      parts.forEach((part, position) => {
        const filter = buildFilter(part, options.addresses, options.topics);
        out(
          options.json
            ? JSON.stringify(filter)
            : `chunk ${position + 1}/${parts.length} ${hexBlock(part.from)} -> ${hexBlock(part.to)}`,
        );
      });
      return 0;
    }
    const filter: LogFilter = buildFilter(window, options.addresses, options.topics);
    out(options.json ? JSON.stringify(filter) : renderFilter(filter));
    return 0;
  } catch (error) {
    if (error instanceof FilterError) {
      out(`evfilter: ${error.message}`);
      return 3;
    }
    throw error;
  }
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("cli.ts") || entry.endsWith("evfilter")) {
  process.exitCode = run(process.argv.slice(2), (line) => console.log(line));
}
