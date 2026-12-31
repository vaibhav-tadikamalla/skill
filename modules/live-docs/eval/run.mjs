#!/usr/bin/env node
// Usage:
//   node eval/run.mjs validate [--set main]         check every task against its two reference answers (no model)
//   node eval/run.mjs run --round r2 --set main --arms plain,module --reps 2 [--batch 10] [--model haiku] [--tasks a,b] [--seed 1]
//     --set: tasks (round 1), main (the main test), locked. Finished runs are skipped, so the same command continues a stopped round.
//     Raw rows go to eval/runs/<round>.jsonl (gitignored) and are copied to eval/results/ when the round is complete.
//     --noshell: Claude cannot run code (exploratory condition, not part of the target)   --affected: only tasks hit by a change
//   node eval/run.mjs report --round r1
import { spawnSync, spawn } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MODULE = resolve(HERE, "..");
const [mode, ...rest] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith("--")) opt[rest[i].slice(2)] = rest[i + 1]?.startsWith("--") || rest[i + 1] === undefined ? true : rest[++i];

const load = (where) => readdirSync(join(HERE, where)).sort().map((id) => ({ dir: join(HERE, where, id), locked: where === "locked", ...JSON.parse(readFileSync(join(HERE, where, id, "task.json"), "utf8")) }));

function workspace(task) {
  const root = mkdtempSync(join(tmpdir(), "app-"));
  const cwd = join(root, "project");
  cpSync(join(task.dir, "project"), cwd, { recursive: true });
  const [cmd, args] = task.ecosystem === "py" ? ["uv", ["sync", "-q", "--frozen", "--no-install-project"]] : ["npm", ["ci", "--silent", "--ignore-scripts", "--prefer-offline", "--no-audit", "--no-fund"]];
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`setup failed for ${task.id}: ${r.stderr}`);
  spawnSync("git", ["init", "-q"], { cwd });
  writeFileSync(join(cwd, ".gitignore"), ".venv/\nnode_modules/\n__pycache__/\n");
  return { root, cwd };
}

function check(task, cwd) {
  const file = task.ecosystem === "py" ? "check.py" : "check.mjs";
  const dest = join(cwd, `zz_hidden_${file}`);
  copyFileSync(join(task.dir, file), dest);
  const r = task.ecosystem === "py"
    ? spawnSync(join(cwd, ".venv/bin/python"), [dest], { cwd, encoding: "utf8", timeout: 60000 })
    : spawnSync("node", ["--experimental-strip-types", "--no-warnings", dest], { cwd, encoding: "utf8", timeout: 60000 });
  rmSync(dest, { force: true });
  return { pass: r.status === 0, error: r.status === 0 ? "" : (r.stderr || String(r.error)).trim().split("\n").filter((l) => /Error|assert/.test(l)).slice(-2).join(" | ").slice(0, 400) };
}

const cleanEnv = () => {
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (/^(CLAUDECODE|CLAUDE_CODE_SYNC_|CLAUDE_CODE_ADDITIONAL|CLAUDE_ADDITIONAL|CLAUDE_CODE_MCP_|CLAUDE_CODE_REQUIRED_PLUGINS|CLAUDE_EFFORT|LIVE_DOCS)/.test(k)) delete e[k];
  return e;
};

function claude(task, arm, cwd, model, logFile) {
  const args = ["-p", task.prompt, "--model", model, "--output-format", "stream-json", "--verbose", "--include-hook-events",
    "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence", "--permission-mode", "acceptEdits",
    "--allowedTools", "Bash,Read,Write,Edit,Glob,Grep", "--disallowedTools", "WebSearch,WebFetch,Agent", "--max-budget-usd", "1"];
  if (opt.noshell) { args[args.indexOf("--allowedTools") + 1] = "Read,Write,Edit,Glob,Grep"; args[args.indexOf("--disallowedTools") + 1] += ",Bash,Monitor"; }
  if (arm.startsWith("module")) args.push("--plugin-dir", MODULE);
  if (arm === "context") args.splice(args.indexOf("--allowedTools") + 1, 1, "Bash,Read,Write,Edit,Glob,Grep,mcp__context"), args.push("--mcp-config", join(HERE, "context-mcp.json"));
  return new Promise((done) => {
    let out = "";
    const p = spawn("claude", args, { cwd, env: cleanEnv(), stdio: ["ignore", "pipe", "pipe"] });
    const t = setTimeout(() => p.kill("SIGKILL"), 600000);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", () => { clearTimeout(t); writeFileSync(logFile, out); done(out.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } })); });
  });
}

async function run() {
  const round = opt.round, model = opt.model ?? "haiku", reps = Number(opt.reps ?? 1), arms = opt.arms.split(",");
  let tasks = load(opt.set ?? (opt.exam ? "locked" : "tasks"));
  if (opt.affected) tasks = tasks.filter((t) => t.trap !== "none");
  if (opt.tasks) tasks = tasks.filter((t) => opt.tasks.split(",").includes(t.id));
  const jobs = [];
  for (let rep = 1; rep <= reps; rep++) for (const task of tasks) for (const arm of arms) jobs.push({ rep, task, arm });
  // Same seed, same mixed order.
  let s = Number(opt.seed ?? 1);
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
  if (jobs.length > 40) throw new Error(`${jobs.length} runs is over the limit of 40 per round`);
  const logs = join(HERE, "runs", round); mkdirSync(logs, { recursive: true }); mkdirSync(join(HERE, "results"), { recursive: true });
  const results = join(HERE, "runs", `${round}.jsonl`), final = join(HERE, "results", `${round}.jsonl`);
  if (existsSync(final)) throw new Error(`round ${round} is already complete`);
  const key = (task, arm, rep) => `${task} ${arm} ${rep}`;
  const readRows = () => existsSync(results) ? readFileSync(results, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const done = new Set(readRows().map((r) => key(r.task, r.arm, r.rep)));
  const missing = jobs.filter((j) => !done.has(key(j.task.id, j.arm, j.rep)));
  const queue = missing.slice(0, Number(opt.batch ?? 40));
  console.log(`${jobs.length} runs in the round, ${done.size} done, ${queue.length} now, model ${model}`);
  let limited = false;
  const worker = async () => {
    for (let job; !limited && (job = queue.shift()); ) {
      const { task, arm, rep } = job;
      const { root, cwd } = workspace(task);
      const events = await claude(task, arm, cwd, model, join(logs, `${task.id}.${arm}.${rep}.jsonl`));
      const res = events.findLast((e) => e.type === "result") ?? {};
      const init = events.find((e) => e.type === "system" && e.subtype === "init") ?? {};
      const hooks = events.filter((e) => e.subtype === "hook_response");
      // A run that never got an answer from the model (usage limit, network) is not a result: stop and run it again later.
      if (res.is_error && !(res.num_turns > 1) || !res.subtype) {
        limited = true;
        console.log(`STOPPED at ${task.id} ${arm} #${rep}: ${String(res.result ?? "no result").slice(0, 200)}`);
        rmSync(root, { recursive: true, force: true });
        continue;
      }
      const c = check(task, cwd);
      const src = join(cwd, task.target);
      const row = { round, model: Object.keys(res.modelUsage ?? {}).join("+"), task: task.id, group: task.group, trap: task.trap, locked: task.locked, arm, rep, pass: c.pass, error: c.error,
        cost: res.total_cost_usd, turns: res.num_turns, ms: res.duration_ms, tokens_in: res.usage && res.usage.input_tokens + res.usage.cache_creation_input_tokens + res.usage.cache_read_input_tokens, tokens_out: res.usage?.output_tokens,
        notes: hooks.filter((h) => (h.stdout ?? h.output ?? "").includes("additionalContext")).length, hook_calls: hooks.length,
        mcp_calls: events.flatMap((e) => e.message?.content ?? []).filter((b) => b.type === "tool_use" && b.name.startsWith("mcp__")).length,
        plugins: (init.plugins ?? []).map((p) => p.name), status: res.subtype ?? "no result", code: existsSync(src) ? readFileSync(src, "utf8") : "" };
      appendFileSync(results, JSON.stringify(row) + "\n");
      console.log(`${row.pass ? "PASS" : "FAIL"} ${task.id} ${arm} #${rep} $${row.cost?.toFixed(4)} turns=${row.turns} notes=${row.notes} ${row.error.slice(0, 140)}`);
      rmSync(root, { recursive: true, force: true });
    }
  };
  await Promise.all(Array.from({ length: Number(opt.jobs ?? 3) }, worker));
  const n = readRows().length;
  if (n === jobs.length) copyFileSync(results, final);
  console.log(`${n} of ${jobs.length} runs saved${n === jobs.length ? ", round complete" : ""}`);
}

const wilson = (k, n) => { if (!n) return "-"; const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return `${Math.round(100 * (m - h) / d)}-${Math.round(100 * (m + h) / d)}%`; };
function fisher(a, b, c, d) { // two-sided p for [[a,b],[c,d]]
  const lf = (n) => { let r = 0; for (let i = 2; i <= n; i++) r += Math.log(i); return r; };
  const n = a + b + c + d, P = (x) => Math.exp(lf(a + b) + lf(c + d) + lf(a + c) + lf(b + d) - lf(n) - lf(x) - lf(a + b - x) - lf(a + c - x) - lf(d - a + x));
  let p = 0; const p0 = P(a);
  for (let x = Math.max(0, a - d); x <= Math.min(a + b, a + c); x++) if (P(x) <= p0 * 1.0000001) p += P(x);
  return Math.min(1, p);
}
function report() {
  const rows = opt.round.split(",").flatMap((r) => readFileSync(join(HERE, "results", `${r}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l)));
  const arms = [...new Set(rows.map((r) => r.arm))].sort((a, b) => (a === "plain" ? -1 : b === "plain" ? 1 : a < b ? -1 : 1));
  const mean = (x) => x.reduce((a, b) => a + b, 0) / (x.length || 1);
  for (const [name, f] of [["changed libraries", (r) => r.group === "changed"], ["  of these, affected by a change", (r) => r.group === "changed" && r.trap !== "none"], ["stable libraries", (r) => r.group === "stable"], ["all", () => true]]) {
    console.log(`\n${name}`);
    const base = rows.filter((r) => f(r) && r.arm === "plain");
    for (const arm of arms) {
      const x = rows.filter((r) => f(r) && r.arm === arm); if (!x.length) continue;
      const k = x.filter((r) => r.pass).length, cost = mean(x.map((r) => r.cost)), bk = base.filter((r) => r.pass).length;
      console.log(`  ${arm.padEnd(12)} pass ${k}/${x.length} (95% ${wilson(k, x.length)})  cost $${cost.toFixed(5)} ${arm === "plain" ? "" : `(${(100 * (cost / mean(base.map((r) => r.cost)) - 1)).toFixed(1)}%)`} turns ${mean(x.map((r) => r.turns)).toFixed(1)}  in ${Math.round(mean(x.map((r) => r.tokens_in)))} out ${Math.round(mean(x.map((r) => r.tokens_out)))}  ${(mean(x.map((r) => r.ms)) / 1000).toFixed(0)}s  notes fired in ${x.filter((r) => r.notes).length} ${arm === "plain" || !base.length ? "" : `Fisher p=${fisher(k, x.length - k, bk, base.length - bk).toFixed(3)}`}`);
    }
  }
  console.log("\nper task (pass/runs)");
  for (const t of [...new Set(rows.map((r) => r.task))].sort()) console.log(`  ${t.padEnd(24)} ${arms.map((a) => { const x = rows.filter((r) => r.task === t && r.arm === a); return `${a} ${x.filter((r) => r.pass).length}/${x.length}`; }).join("  ")}`);
}

async function validate() {
  let bad = 0;
  const queue = (opt.set ? [opt.set] : ["tasks", "locked", "main"]).flatMap(load).flatMap((task) => ["good", "oldstyle", "wrong"].filter((r) => existsSync(join(task.dir, "ref", `${r}.${task.target.split(".").pop()}`))).map((ref) => ({ task, ref })));
  const here = fileURLToPath(import.meta.url);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j; (j = queue.shift()); ) await new Promise((ok) => {
      const p = spawn(process.execPath, [here, "validate-one", "--dir", j.task.dir, "--ref", j.ref], { stdio: ["ignore", "inherit", "inherit"] });
      p.on("close", (code) => { if (code) bad++; ok(); });
    });
  }));
  console.log(bad ? `${bad} wrong` : "all as expected");
  process.exitCode = bad ? 1 : 0;
}
function validateOne() {
  const task = { dir: opt.dir, ...JSON.parse(readFileSync(join(opt.dir, "task.json"), "utf8")) };
  const { root, cwd } = workspace(task);
  copyFileSync(join(task.dir, "ref", `${opt.ref}.${task.target.split(".").pop()}`), join(cwd, task.target));
  const c = check(task, cwd), want = opt.ref === "good" || (opt.ref === "oldstyle" && task.trap === "none");
  rmSync(root, { recursive: true, force: true });
  console.log(`${c.pass === want ? "ok " : "BAD"} ${task.id} ${opt.ref}: ${c.pass ? "passes" : "fails: " + c.error}`);
  process.exitCode = c.pass === want ? 0 : 1;
}
if (mode === "run") await run(); else if (mode === "report") report(); else if (mode === "validate") await validate(); else if (mode === "validate-one") validateOne(); else console.log("modes: validate, run, report");
