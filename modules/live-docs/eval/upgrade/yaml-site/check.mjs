import { run } from "./zz_harness.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readConfig } from "./src/config.js";
import { published } from "./src/posts.js";

const dir = mkdtempSync(join(tmpdir(), "c-"));
const file = (name, text) => { writeFileSync(join(dir, name), text); return join(dir, name); };
const site = file("site.yml", "title: T\nbase: &base\n  port: 80\n  cache: true\nenvironments:\n  production:\n    <<: *base\n    port: 443\n");

await run({
  shared_settings: () => assert.deepEqual(readConfig(site, "production"), { title: "T", port: 443, cache: true }),
  empty_overrides: () => assert.deepEqual(readConfig(site, "production", file("o.yml", "")).port, 443),
  post_dates: () => {
    const post = (t, d) => `---\ntitle: ${t}\ndate: ${d}\n---\nText\n`;
    const got = published([post("old", "2026-01-05"), post("new", "2026-02-07"), post("later", "2099-01-01")], new Date("2026-06-01"));
    assert.deepEqual(got.map((p) => p.title), ["new", "old"]);
  },
});
