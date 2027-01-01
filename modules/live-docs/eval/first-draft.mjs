#!/usr/bin/env node
// Usage: node eval/first-draft.mjs <round> <set>
// No model. Runs the hidden check again on two versions of every answer in the logs: the first file Claude wrote, and the final one.
// Shows whether plain Claude avoids a trap at once or repairs it after testing.
import { spawn } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [round, set] = process.argv.slice(2);
const rows = readFileSync(join(HERE, "results", `${round}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const sh = (cmd, args, cwd) => new Promise((ok) => spawn(cmd, args, { cwd, stdio: "ignore", timeout: 60000 }).on("close", ok).on("error", () => ok(1)));
const out = [];
await Promise.all([...new Set(rows.map((r) => r.task))].map(async (id) => {
  const dir = join(HERE, set, id), t = JSON.parse(readFileSync(join(dir, "task.json"), "utf8")), py = t.ecosystem === "py";
  const root = mkdtempSync(join(tmpdir(), "draft-")), cwd = join(root, "project");
  cpSync(join(dir, "project"), cwd, { recursive: true });
  await (py ? sh("uv", ["sync", "-q", "--frozen", "--no-install-project"], cwd) : sh("npm", ["ci", "--silent", "--ignore-scripts", "--prefer-offline"], cwd));
  const file = `zz_hidden_check.${py ? "py" : "mjs"}`; copyFileSync(join(dir, `check.${py ? "py" : "mjs"}`), join(cwd, file));
  const start = readFileSync(join(cwd, t.target), "utf8");
  const test = async (code) => { writeFileSync(join(cwd, t.target), code); return (await (py ? sh(join(cwd, ".venv/bin/python"), [file], cwd) : sh("node", ["--experimental-strip-types", "--no-warnings", file], cwd))) === 0; };
  for (const r of rows.filter((r) => r.task === id)) {
    const uses = readFileSync(join(HERE, "runs", round, `${id}.${r.arm}.${r.rep}.jsonl`), "utf8").split("\n").flatMap((l) => { try { return JSON.parse(l).message?.content ?? []; } catch { return []; } }).filter((b) => b?.type === "tool_use" && b.input?.file_path?.endsWith(t.target) && ["Write", "Edit"].includes(b.name));
    const u = uses[0]; const first = !u ? null : u.name === "Write" ? u.input.content : start.replace(u.input.old_string, () => u.input.new_string);
    out.push({ id, group: r.group, arm: r.arm, rep: r.rep, first: first === null ? "unknown" : (await test(first)) ? "pass" : "FAIL", final: (await test(r.code)) ? "pass" : "FAIL", writes: uses.length, notes: r.notes });
  }
  rmSync(root, { recursive: true, force: true });
}));
out.sort((a, b) => (a.group + a.id + a.arm + a.rep < b.group + b.id + b.arm + b.rep ? -1 : 1));
for (const o of out) console.log(`${o.group.padEnd(8)} ${o.id.padEnd(20)} ${o.arm.padEnd(7)} #${o.rep} first ${o.first.padEnd(7)} final ${o.final} writes ${o.writes} notes ${o.notes}`);
for (const g of ["changed", "stable"]) for (const a of ["plain", "module"]) { const x = out.filter((o) => o.group === g && o.arm === a); console.log(`${g} ${a}: first draft ${x.filter((o) => o.first === "pass").length}/${x.length}, final ${x.filter((o) => o.final === "pass").length}/${x.length}`); }
