#!/usr/bin/env node
// Upgrade tasks: Claude moves an existing project to a new major version, hidden checks run the code afterwards.
//   node eval/upgrade.mjs validate --set upgrade
//       no model. Proves per task: (1) today's code on the old version passes its tests and every hidden check, (2) the same code on the
//       new version still passes its own tests but fails at least 2 hidden checks, (3) a right answer passes everything.
//   node eval/upgrade.mjs run --round n1 --set upgrade --arms plain --reps 2 --model haiku [--batch 10] [--jobs 4] [--tasks a,b]
//       finished runs are skipped, so the same command continues a stopped round
//   node eval/upgrade.mjs report --round n1[,n2]
import { spawn } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), MODULE = resolve(HERE, "..");
const [mode, ...rest] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith("--")) opt[rest[i].slice(2)] = rest[i + 1]?.startsWith("--") || rest[i + 1] === undefined ? true : rest[++i];
const load = (set) => readdirSync(join(HERE, set)).sort().map((id) => ({ dir: join(HERE, set, id), set, ...JSON.parse(readFileSync(join(HERE, set, id, "task.json"), "utf8")) }));
const sh = (cmd, args, cwd, ms = 180000, env = cleanEnv()) => new Promise((ok) => {
  let out = "";
  const p = spawn(cmd, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] }), t = setTimeout(() => p.kill("SIGKILL"), ms);
  p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d));
  p.on("error", (e) => (out += e)); p.on("close", (code) => { clearTimeout(t); ok({ code, out }); });
});
function cleanEnv() {
  const e = { ...process.env, npm_config_update_notifier: "false" };
  for (const k of Object.keys(e)) if (/^(CLAUDECODE|CLAUDE_CODE_SYNC_|CLAUDE_CODE_ADDITIONAL|CLAUDE_ADDITIONAL|CLAUDE_CODE_MCP_|CLAUDE_CODE_REQUIRED_PLUGINS|CLAUDE_EFFORT|LIVE_DOCS|VIRTUAL_ENV)/.test(k)) delete e[k];
  return e;
}
const py = (t) => t.ecosystem === "py";

async function workspace(task) {
  const root = mkdtempSync(join(tmpdir(), "app-")), cwd = join(root, "project");
  cpSync(join(task.dir, "project"), cwd, { recursive: true });
  writeFileSync(join(cwd, ".gitignore"), ".venv/\nnode_modules/\n__pycache__/\n.pytest_cache/\n");
  const r = py(task) ? await sh("uv", ["sync", "-q", "--frozen"], cwd) : await sh("npm", ["ci", "--silent", "--ignore-scripts", "--prefer-offline", "--no-audit", "--no-fund"], cwd);
  if (r.code !== 0) throw new Error(`setup failed for ${task.id}: ${r.out}`);
  await sh("sh", ["-c", "git init -q && git add -A && git -c user.name=dev -c user.email=dev@example.com commit -qm 'Initial commit'"], cwd);
  return { root, cwd };
}
const upgrade = (task, cwd) => py(task)
  ? sh("uv", ["add", "-q", ...Object.entries(task.libraries).map(([n, v]) => `${n}>=${v}`)], cwd)
  : sh("npm", ["install", "--silent", "--ignore-scripts", "--no-audit", "--no-fund", ...Object.entries(task.libraries).map(([n, v]) => `${n}@^${v}`)], cwd);
const tests = (task, cwd) => py(task) ? sh("uv", ["run", "-q", "--frozen", "pytest", "-q"], cwd) : sh("npm", ["test", "--silent"], cwd);

async function check(task, cwd) {
  // What a colleague would get from the repository: install from its own files, then run the code.
  const sync = py(task) ? await sh("uv", ["sync", "-q"], cwd) : await sh("npm", ["install", "--silent", "--ignore-scripts", "--no-audit", "--no-fund"], cwd);
  const ext = py(task) ? "py" : "mjs", file = `zz_check.${ext}`;
  copyFileSync(join(HERE, "lib", `harness.${ext}`), join(cwd, `zz_harness.${ext}`)); copyFileSync(join(task.dir, `check.${ext}`), join(cwd, file));
  const versions = {};
  for (const lib of Object.keys(task.libraries)) {
    const r = py(task) ? await sh(join(cwd, ".venv/bin/python"), ["-c", `import importlib.metadata as m; print(m.version("${lib}"))`], cwd) : { out: existsSync(join(cwd, "node_modules", lib, "package.json")) ? JSON.parse(readFileSync(join(cwd, "node_modules", lib, "package.json"), "utf8")).version : "none" };
    versions[lib] = r.out.trim().split("\n").pop();
  }
  const upgraded = Object.entries(task.libraries).every(([lib, v]) => parseInt(versions[lib]) >= v);
  const r = py(task) ? await sh(join(cwd, ".venv/bin/python"), ["-W", "ignore", file], cwd, 60000) : await sh("node", ["--no-warnings", file], cwd, 60000);
  let behaviours; try { behaviours = JSON.parse(r.out.split("\n@@")[1].split("\n")[0]); } catch { behaviours = Object.fromEntries(Object.keys(task.behaviours).map((b) => [b, `crash: ${(r.out + sync.out).trim().slice(-300)}`])); }
  for (const f of [file, `zz_harness.${ext}`]) rmSync(join(cwd, f), { force: true });
  return { pass: upgraded && Object.values(behaviours).every((b) => !b), upgraded, versions, behaviours };
}

async function validate() {
  let bad = 0;
  const queue = load(opt.set ?? "upgrade"), lines = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let task; (task = queue.shift()); ) {
      const { root, cwd } = await workspace(task), say = (ok, text) => { if (!ok) bad++; lines.push(`${ok ? "ok " : "BAD"} ${task.id.padEnd(18)} ${text}`); };
      const fails = (c) => Object.entries(c.behaviours).filter(([, e]) => e).map(([b, e]) => `${b} (${e.replace(/\s+/g, " ").slice(0, 90)})`);
      let t = await tests(task, cwd), c = await check(task, cwd);
      say(t.code === 0 && !fails(c).length, `old version, today's code: tests ${t.code === 0 ? "pass" : "FAIL " + t.out.slice(-400)}, hidden ${Object.keys(c.behaviours).length - fails(c).length}/${Object.keys(c.behaviours).length} ${fails(c)}`);
      const u = await upgrade(task, cwd); if (u.code) say(false, u.out);
      t = await tests(task, cwd); c = await check(task, cwd);
      say(t.code === 0 && fails(c).length >= 2 && c.upgraded, `new version, today's code: tests ${t.code === 0 ? "pass" : "FAIL " + t.out.slice(-400)}, hidden fails: ${fails(c).join("; ")}`);
      cpSync(join(task.dir, "good"), cwd, { recursive: true });
      t = await tests(task, cwd); c = await check(task, cwd);
      say(t.code === 0 && c.pass, `new version, right answer: tests ${t.code === 0 ? "pass" : "FAIL " + t.out.slice(-400)}, hidden ${c.pass ? "all pass" : fails(c)} ${JSON.stringify(c.versions)}`);
      rmSync(root, { recursive: true, force: true });
    }
  }));
  console.log(lines.sort((a, b) => (a.slice(4, 22) < b.slice(4, 22) ? -1 : 1)).join("\n") + `\n${bad ? bad + " wrong" : "all as expected"}`);
  process.exitCode = bad ? 1 : 0;
}

function claude(task, arm, cwd, model, log) {
  let prompt = task.prompt;
  const args = ["--model", model, "--output-format", "stream-json", "--verbose", "--include-hook-events", "--setting-sources", "", "--strict-mcp-config",
    "--no-session-persistence", "--permission-mode", "acceptEdits", "--allowedTools", "Bash,Read,Write,Edit,Glob,Grep,WebFetch", "--disallowedTools", "WebSearch,Agent", "--max-budget-usd", "3"];
  if (arm.startsWith("module")) args.push("--plugin-dir", MODULE);
  if (arm === "guide") {
    const dir = join(cwd, "..", "guide"); cpSync(join(HERE, "guides", task.id), dir, { recursive: true });
    args.push("--add-dir", dir); prompt += `\n\nThe official upgrade guide is in ${dir} (${readdirSync(dir).join(", ")}).`;
  }
  return sh("claude", ["-p", prompt, ...args], cwd, 900000).then(({ out }) => { writeFileSync(log, out); return out.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); });
}

async function run() {
  const { round, model = "haiku" } = opt, arms = opt.arms.split(","), reps = Number(opt.reps ?? 1);
  let tasks = load(opt.set ?? "upgrade"); if (opt.tasks) tasks = tasks.filter((t) => opt.tasks.split(",").includes(t.id));
  const jobs = [];
  for (let rep = 1; rep <= reps; rep++) for (const task of tasks) for (const arm of arms) jobs.push({ rep, task, arm });
  let s = Number(opt.seed ?? 1); const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
  const logs = join(HERE, "runs", round), raw = join(HERE, "runs", `${round}.jsonl`), final = join(HERE, "results", `${round}.jsonl`);
  if (existsSync(final)) throw new Error(`round ${round} is already complete`);
  mkdirSync(logs, { recursive: true });
  const read = () => existsSync(raw) ? readFileSync(raw, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const done = new Set(read().map((r) => `${r.task} ${r.arm} ${r.rep}`));
  const queue = jobs.filter((j) => !done.has(`${j.task.id} ${j.arm} ${j.rep}`)).slice(0, Number(opt.batch ?? 10));
  console.log(`${jobs.length} runs in the round, ${done.size} done, ${queue.length} now, model ${model}`);
  let stopped = false;
  await Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, async () => {
    for (let job; !stopped && (job = queue.shift()); ) {
      const { task, arm, rep } = job, { root, cwd } = await workspace(task);
      const events = await claude(task, arm, cwd, model, join(logs, `${task.id}.${arm}.${rep}.jsonl`));
      const res = events.findLast((e) => e.type === "result") ?? {}, u = res.usage ?? {}, hooks = events.filter((e) => e.subtype === "hook_response");
      // No answer from the model (usage limit, network) is not a result: stop, and do it again later.
      if (!res.subtype || (res.is_error && res.subtype === "success")) {
        stopped = true; console.log(`STOPPED at ${task.id} ${arm} #${rep}: ${String(res.result ?? "no result").slice(0, 200)}`);
      } else {
        const c = await check(task, cwd), t = await tests(task, cwd);
        const diff = (await sh("git", ["diff", "HEAD", "--", ".", ":!uv.lock", ":!package-lock.json"], cwd)).out;
        const row = { round, model, set: task.set, task: task.id, arm, rep, ...c, tests: t.code === 0, cost: res.total_cost_usd, turns: res.num_turns, ms: res.duration_ms,
          input: u.input_tokens, cache_write: u.cache_creation_input_tokens, cache_read: u.cache_read_input_tokens, output: u.output_tokens,
          notes: hooks.filter((h) => (h.stdout ?? h.output ?? "").includes("additionalContext")).length,
          fetched: events.flatMap((e) => e.message?.content ?? []).filter((b) => b?.type === "tool_use" && (b.name === "WebFetch" || /curl|wget/.test(b.input?.command ?? ""))).length, status: res.subtype, answer: res.result ?? "", diff };
        appendFileSync(raw, JSON.stringify(row) + "\n");
        console.log(`${row.pass ? "PASS" : "FAIL"} ${task.id} ${arm} #${rep} $${row.cost?.toFixed(3)} turns=${row.turns} ${(row.ms / 1000).toFixed(0)}s notes=${row.notes} ${row.upgraded ? "" : "NOT UPGRADED "}${Object.entries(row.behaviours).filter(([, e]) => e).map(([b, e]) => `${b}: ${e.replace(/\s+/g, " ").slice(0, 80)}`).join("; ")}`);
      }
      rmSync(root, { recursive: true, force: true });
    }
  }));
  const n = read().length;
  if (n === jobs.length) { mkdirSync(dirname(final), { recursive: true }); copyFileSync(raw, final); }
  console.log(`${n} of ${jobs.length} runs saved${n === jobs.length ? ", round complete" : ""}`);
}

const wilson = (k, n) => { if (!n) return "-"; const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return `${Math.round(100 * (m - h) / d)}-${Math.round(100 * (m + h) / d)}%`; };
function report() {
  const rows = opt.round.split(",").flatMap((r) => readFileSync([join(HERE, "results", `${r}.jsonl`), join(HERE, "runs", `${r}.jsonl`)].find(existsSync), "utf8").trim().split("\n").map((l) => JSON.parse(l)));
  const meta = Object.fromEntries([...new Set(rows.map((r) => r.set))].flatMap(load).map((t) => [t.id, t]));
  const mean = (x) => x.reduce((a, b) => a + b, 0) / (x.length || 1);
  const range = (x) => { if (x.length < 2) return "-"; const draws = Array.from({ length: 2000 }, () => mean(x.map(() => x[Math.floor(Math.random() * x.length)]))).sort((a, b) => a - b); return [draws[50], draws[1949]]; };
  const group = (r) => `${r.model} ${r.arm}`;
  for (const g of [...new Set(rows.map(group))].sort()) {
    const x = rows.filter((r) => group(r) === g), k = x.filter((r) => r.pass).length, sum = x.reduce((a, r) => a + r.cost, 0), b = range(x.map((r) => r.cost));
    const beh = (cov) => { const all = x.flatMap((r) => Object.entries(r.behaviours).filter(([n]) => cov === undefined || meta[r.task].behaviours[n] === cov)); const p = all.filter(([, e]) => !e).length; return `${p}/${all.length} (${wilson(p, all.length)})`; };
    console.log(`\n${g}\n  tasks passed ${k}/${x.length} (${wilson(k, x.length)})   hidden behaviours kept ${beh()}  [covered by notes ${beh(true)}, not covered ${beh(false)}]   own tests pass ${x.filter((r) => r.tests).length}   upgraded ${x.filter((r) => r.upgraded).length}`);
    console.log(`  cost per run $${mean(x.map((r) => r.cost)).toFixed(4)} (${b[0]?.toFixed?.(4)}-${b[1]?.toFixed?.(4)})   cost per finished task $${k ? (sum / k).toFixed(4) : "-"}   turns ${mean(x.map((r) => r.turns)).toFixed(1)}   ${(mean(x.map((r) => r.ms)) / 1000).toFixed(0)}s`);
    console.log(`  tokens per run: ${["input", "cache_write", "cache_read", "output"].map((f) => { const q = range(x.map((r) => r[f])); return `${f} ${Math.round(mean(x.map((r) => r[f])))} (${Math.round(q[0])}-${Math.round(q[1])})`; }).join(", ")}   notes in ${x.filter((r) => r.notes).length}   looked up online ${x.filter((r) => r.fetched).length}`);
  }
  console.log("\nper task, runs passed and behaviours lost");
  for (const t of [...new Set(rows.map((r) => r.task))].sort()) for (const g of [...new Set(rows.map(group))].sort()) { const x = rows.filter((r) => r.task === t && group(r) === g); if (!x.length) continue; const lost = {}; for (const r of x) for (const [b, e] of Object.entries(r.behaviours)) if (e) lost[b] = (lost[b] ?? 0) + 1; console.log(`  ${t.padEnd(18)} ${g.padEnd(16)} ${x.filter((r) => r.pass).length}/${x.length}  ${Object.entries(lost).map(([b, n]) => `${b} x${n}`).join(", ")}`); }
}
if (mode === "run") await run(); else if (mode === "report") report(); else if (mode === "validate") await validate(); else console.log("modes: validate, run, report");
