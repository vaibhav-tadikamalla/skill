import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "guard-"));
writeFileSync(join(dir, "big.js"), "x\n".repeat(900)); writeFileSync(join(dir, "small.js"), "x\n".repeat(20)); writeFileSync(join(dir, "bin"), Buffer.concat([Buffer.alloc(9), Buffer.from("\n".repeat(900))]));
let n = 0;
function run(tool_name, tool_input, session_id = `s${process.pid}-${n++}`, raw) {
  const r = spawnSync("node", [new URL("../dist/guard.js", import.meta.url).pathname], { input: raw ?? JSON.stringify({ session_id, cwd: dir, tool_name, tool_input }), encoding: "utf8" });
  assert.equal(r.status, 0); assert.equal(r.stderr, ""); return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : undefined;
}
const bash = (command, s) => run("Bash", { command }, s);

test("narrows a Read of a whole big file and says so", () => {
  const r = run("Read", { file_path: join(dir, "big.js") });
  assert.equal(r.updatedInput.limit, 150); assert.equal(r.updatedInput.file_path, join(dir, "big.js")); assert.match(r.additionalContext, /1-150 of 900/);
});
test("leaves every other Read alone", () => {
  for (const i of [{ file_path: "small.js" }, { file_path: "big.js", limit: 800 }, { file_path: "big.js", offset: 1 }, { file_path: "bin" }, { file_path: "none" }, { file_path: "." }, {}]) assert.equal(run("Read", i), undefined);
});
test("stops a bulk print once, then lets it run", () => {
  for (const c of ["cat big.js", "cd . && cat small.js big.js", "sed -n 1,200p big.js; sed -n 300,450p big.js", "sed -n '1,200p;300,450p' big.js", "sed -n '10,$p' big.js"]) {
    const s = `t${process.pid}-${n++}`, r = bash(c, s);
    assert.equal(r?.permissionDecision, "deny", c); assert.match(r.permissionDecisionReason, /big\.js 900/); assert.equal(bash(c, s), undefined, c);
  }
});
test("never stops a command that does other work, or prints little", () => {
  for (const c of ["cat small.js", "sed -n 1,80p big.js", "cat big.js | grep x", "cat big.js > copy", "npm test; cat big.js", "cat big.js && rm small.js", "cat <<'E' > a\nhi\nE", "sed -i s/x/y/ big.js", "cat none", "grep -n x big.js", ""]) assert.equal(bash(c), undefined, c);
});
test("bad input never breaks a call", () => {
  for (const raw of ["", "{", "null", "[]", '{"tool_name":"Bash"}', '{"tool_name":"Read","tool_input":null}']) assert.equal(run("", {}, "", raw), undefined);
});
