import { test } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";

const hook = (file, input, env = {}) => {
  const r = spawnSync(process.execPath, [new URL(`../dist/${file}`, import.meta.url).pathname],
    { input: typeof input === "string" ? input : JSON.stringify(input), encoding: "utf8", timeout: 5000, env: { ...process.env, LEAN_OUTPUT: "", ...env } });
  assert.equal(r.status, 0); assert.equal(r.stderr, "");
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
};

test("rules: same bytes each time, small, right event, off switch", () => {
  const a = hook("rules.js", { hook_event_name: "SessionStart", source: "startup" });
  const b = hook("rules.js", { hook_event_name: "SubagentStart" });
  assert.equal(a.additionalContext, b.additionalContext);
  assert.equal(b.hookEventName, "SubagentStart");
  assert.ok(a.additionalContext.length > 100 && a.additionalContext.length <= 1400, String(a.additionalContext.length));
  assert.equal(hook("rules.js", {}, { LEAN_OUTPUT: "off" }), null);
});

test("broken input never breaks the session", () => {
  for (const bad of ["", "{", "null", "[]", "42"]) hook("rules.js", bad);
});
