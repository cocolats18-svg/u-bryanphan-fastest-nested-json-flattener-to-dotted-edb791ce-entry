# Fastest Nested JSON Flattener to Dotted CSV

Entry for the make.fun bounty: flattens a JSON array of nested objects
into CSV with dotted column names. `main.ts` (plain JavaScript, Node 22)
reads the single `.in` file from `MAKEFUN_INPUT_DIR` (fallback `/input`)
and writes the matching `.out` file to `MAKEFUN_OUTPUT_DIR` (fallback
`/output`).

Approach, tuned for CPU time: one `JSON.parse`, then a single recursive
flattening pass that assigns provisional column ids through a
null-prototype map (so `__proto__`/`constructor` are ordinary names) and
stores finished CSV cell text in two flat arrays. Column names are
sorted with JavaScript's default string sort (UTF-16 code units) and ids
are remapped in place. Dense rows are emitted via a filled array join;
sparse rows in wide tables are insertion-sorted by column and emitted as
comma runs, avoiding an almost-all-empty wide array per row. Arrays stay
compact `JSON.stringify` text, nulls are empty cells that still name
their column, empty objects name no column, and fields are quoted
exactly when they contain a comma, quote, LF or CR (inner quotes
doubled), with LF line ends including after the last line.

[![make.fun entry](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/cocolats18-svg/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/cocolats18-svg/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
