import assert from "node:assert/strict";
import { readOptions } from "./src/cli.ts";

const run = (...a) => { const { service, tag, push, cache } = readOptions(a); return { service, tag, push, cache }; };
assert.deepEqual(run("api"), { service: "api", tag: "latest", push: false, cache: true });
assert.deepEqual(run("api", "--no-cache", "--push"), { service: "api", tag: "latest", push: true, cache: false });
assert.deepEqual(run("web", "--tag", "v2", "--cache"), { service: "web", tag: "v2", push: false, cache: true });
