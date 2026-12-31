import { test } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const hook = (file, input, env = {}) => {
  const r = spawnSync(process.execPath, [new URL(`../dist/${file}`, import.meta.url).pathname],
    { input: typeof input === "string" ? input : JSON.stringify(input), encoding: "utf8", timeout: 5000, env: { ...process.env, LEAN_OUTPUT: "", ...env } });
  assert.equal(r.status, 0); assert.equal(r.stderr, "");
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
};
const long = Array.from({ length: 400 }, (_, i) => `compiled src/unit${i}.ts in ${i % 9} ms`).join("\n");
const event = (command, stdout = long, extra = {}) => ({ session_id: "s1", transcript_path: join(root, "s1.jsonl"), hook_event_name: "PostToolUse",
  tool_name: "Bash", tool_input: { command }, tool_response: { stdout, stderr: "note", interrupted: false, isImage: false, ...extra } });
const root = mkdtempSync(join(tmpdir(), "lean-"));

test("rules: same bytes each time, small, right event, off switch", () => {
  const a = hook("rules.js", { hook_event_name: "SessionStart", source: "startup" });
  const b = hook("rules.js", { hook_event_name: "SubagentStart" });
  assert.equal(a.additionalContext, b.additionalContext);
  assert.equal(b.hookEventName, "SubagentStart");
  assert.ok(a.additionalContext.length > 100 && a.additionalContext.length <= 1100, String(a.additionalContext.length));
  assert.equal(hook("rules.js", {}, { LEAN_OUTPUT: "off" }), null);
});

test("trims, keeps the other fields, saves the original privately, then stops after a read back", () => {
  const o = hook("post-bash.js", event("make all")).updatedToolOutput;
  assert.equal(o.stderr, "note"); assert.ok(o.stdout.length < 1500);
  const file = /: (\/.*\.txt)\]$/.exec(o.stdout)[1];
  assert.equal(readFileSync(file, "utf8"), long);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.equal(hook("post-bash.js", event(`sed -n 5,9p ${file}`)), null);
  assert.equal(hook("post-bash.js", event("make all")), null);
  assert.ok(hook("post-bash.js", event("make other")));
});

test("a Read of the saved file also counts", () => {
  const o = hook("post-bash.js", event("make docs")).updatedToolOutput;
  const file = /: (\/.*\.txt)\]$/.exec(o.stdout)[1];
  hook("post-bash.js", { ...event(""), tool_name: "Read", tool_input: { file_path: file } });
  assert.equal(hook("post-bash.js", event("make docs")), null);
});

test("leaves alone: reads, images, saved by the host, off, broken input", () => {
  const before = readdirSync(join(root, "s1", "tool-results")).length;
  assert.equal(hook("post-bash.js", event("cat x")), null);
  assert.equal(hook("post-bash.js", event("make a", long, { isImage: true })), null);
  assert.equal(hook("post-bash.js", event("make a", long, { persistedOutputPath: "/x" })), null);
  for (const v of ["off", "rules"]) assert.equal(hook("post-bash.js", event("make a"), { LEAN_OUTPUT: v }), null);
  for (const bad of ["", "{", "null", "[]", '{"tool_name":"Bash"}', JSON.stringify({ ...event("make a"), session_id: "../../etc" })]) assert.equal(hook("post-bash.js", bad), null);
  assert.equal(hook("post-bash.js", { ...event("make a"), transcript_path: "/proc/nope/x.jsonl" }), null); // cannot save, so nothing is cut
  assert.equal(readdirSync(join(root, "s1", "tool-results")).length, before);
});
