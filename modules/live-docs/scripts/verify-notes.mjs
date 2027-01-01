// Installs the old and the verified version of each library in temporary folders (4 at a time) and runs every proof:
// the change itself on both versions, and the advice ("fix") on the new one.
// Usage: node scripts/verify-notes.mjs [name]   Needs uv and npm. Not used at run time.
import { execFile } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const NOTES = resolve(dirname(fileURLToPath(import.meta.url)), "../notes");
const sh = (cmd, args, cwd) => new Promise((done) => execFile(cmd, args, { cwd, timeout: 300000 }, (err, stdout, stderr) => done({ ok: !err, stdout, stderr })));
let bad = 0;
const jobs = readdirSync(NOTES).filter((f) => f.endsWith(".json") && (!process.argv[2] || f.includes(process.argv[2])))
  .map((f) => JSON.parse(readFileSync(join(NOTES, f), "utf8"))).flatMap((n) => [{ n, which: "old" }, { n, which: "new" }]);
async function prove({ n, which }) {
  const v = which === "old" ? n.old : n.verified, dir = mkdtempSync(join(tmpdir(), "proof-")), py = n.ecosystem === "py", lines = [];
  let r;
  if (py) { await sh("uv", ["venv", "-q", ".venv"], dir); r = await sh("uv", ["pip", "install", "-q", "-p", ".venv/bin/python", `${n.name}==${v}`], dir); }
  else { writeFileSync(join(dir, "package.json"), '{"type":"module","private":true}'); r = await sh("npm", ["i", "--silent", "--ignore-scripts", "--prefer-offline", "--no-audit", `${n.name}@${v}`], dir); }
  if (!r.ok) { bad++; lines.push(`BAD ${n.name}@${v}: install failed ${r.stderr}`); }
  else for (const e of n.entries) for (const [what, code, want] of [["change", e.proof.code, e.proof[which]], ...(which === "new" ? [["advice", e.proof.fix.code, e.proof.fix.out]] : [])]) {
    const file = join(dir, py ? "p.py" : "p.mjs"); writeFileSync(file, code);
    const o = py ? await sh(join(dir, ".venv/bin/python"), ["-W", "ignore", file], dir) : await sh("node", [file], dir);
    const got = o.ok ? o.stdout : "ERROR", ok = got === want; if (!ok) bad++;
    lines.push(`${ok ? "ok " : "BAD"} ${n.name}@${v} ${e.id} ${what}: ${JSON.stringify(got)}${ok ? "" : ` wanted ${JSON.stringify(want)} ${o.stderr.split("\n").slice(-3).join(" ")}`}`);
  }
  rmSync(dir, { recursive: true, force: true });
  console.log(lines.join("\n"));
}
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift()); ) await prove(j); }));
console.log(bad ? `${bad} bad` : "all proofs hold");
process.exit(bad ? 1 : 0);
