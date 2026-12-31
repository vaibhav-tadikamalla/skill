import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { loadConfig } from "./src/config.ts";

writeFileSync("check.yml", "base: &b {retries: 3, region: eu}\nstaging:\n  <<: *b\n  region: us\nplain:\n  a: 1\n");
assert.deepEqual({ ...loadConfig("check.yml", "staging") }, { retries: 3, region: "us" });
assert.deepEqual({ ...loadConfig("check.yml", "plain") }, { a: 1 });
assert.throws(() => loadConfig("check.yml", "nope"), /nope/);
