import assert from "node:assert/strict";
import { canUpload } from "./src/limits.ts";

const got = [["free", 1], ["free", 5_000_000], ["free", 5_000_001], ["team", 5_000_001], ["team", 60_000_000], ["business", 2_000_000_000], ["business", 2_000_000_001]].map(([p, b]) => canUpload(p, b));
assert.deepEqual(got, [true, true, false, true, false, true, false]);
assert.throws(() => canUpload("gold", 1), Error);
