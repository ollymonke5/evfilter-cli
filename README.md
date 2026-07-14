# evfilter-cli

`evfilter` is a small command-line tool for the `eth_getLogs` JSON-RPC method.
It converts a decimal block window and a set of event topic prefixes into a
filter object a node will accept, and it splits wide windows into node-sized
ranges when a single query would be rejected.

The tool has no runtime dependencies: it runs on the Node 22 type-stripping
loader and reads nothing but its own arguments.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd
```

```text
range   0x112a880 -> 0x112ac68
span    1001 blocks
topics  1
address 0
filter  {"fromBlock":"0x112a880","toBlock":"0x112ac68","topics":["0xdd00...0000"]}
```

Topic prefixes are padded on the right with zeroes to 32 bytes, which matches
how an event signature hash appears in a log entry.

## How it works

1. `parseBlockWindow` splits the `FROM-TO` argument, validates both decimal
   numbers, and rejects inverted windows.
2. `normalizeTopic` and `normalizeAddress` lowercase their input and expand
   topic prefixes to full 32-byte words.
3. `buildFilter` assembles the JSON object, omitting empty `address` and
   `topics` members rather than sending empty arrays.
4. `chunkWindow` walks the window in fixed-size steps so each query stays
   inside the span a node will serve.

## Options

| Flag | Meaning |
| --- | --- |
| `--topic <hex>` | event topic prefix, repeatable, padded to 32 bytes |
| `--address <hex>` | emitter address, repeatable, 20 bytes |
| `--chunk <n>` | split the window into ranges of `n` blocks |
| `--json` | print the filter object only |
| `-h`, `--help` | print usage |

Exit codes: `0` success, `2` usage error, `3` filter validation error.

## Output format

Without `--chunk` the tool prints one rendered block. With `--chunk` it prints
one line per range, numbered in order, or one JSON object per range when
`--json` is set:

```sh
node --experimental-strip-types src/cli.ts 16-20 --chunk 2 --json
```

```text
{"fromBlock":"0x10","toBlock":"0x11"}
{"fromBlock":"0x12","toBlock":"0x13"}
{"fromBlock":"0x14","toBlock":"0x14"}
```

## Development and tests

```sh
node --test --experimental-strip-types tests/
```

The suite covers window parsing, topic padding, address normalisation, chunk
alignment, and the CLI exit codes. Type checking is limited to the erasable
subset, so `npm run check` uses the Node loader rather than `tsc`.

## Limitations

A single filter may span at most 10000 blocks; wider windows must be chunked.
The tool only builds queries, it never contacts a node, and it does not
resolve ABI artifacts into topic hashes for you. Released under the MIT
license, see `LICENSE`.
