import assert from "node:assert/strict";
import { parseArgs } from "./src/cli.ts";

const pick = ({ file, lines, color }) => ({ file, lines, color });
assert.deepEqual(pick(parseArgs(["a.log"])), { file: "a.log", lines: 10, color: true });
assert.deepEqual(pick(parseArgs(["a.log", "--no-color", "-n", "5"])), { file: "a.log", lines: 5, color: false });
assert.deepEqual(pick(parseArgs(["--color", "a.log"])), { file: "a.log", lines: 10, color: true });
