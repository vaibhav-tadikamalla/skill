// Runs tasks against several set-ups and records what happened.
// node run.mjs --round r1 --arms plain:2,module:2,superpowers:1 [--model haiku] [--tasks a,b] [--jobs 3] [--exam | --set gate] [--batch 12] [--dry]
// Raw rows go to runs/<round>.raw.jsonl (not committed). When every planned run is there, they are copied to results/. Starting again runs only what is missing.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, relative } from 'node:path';

const here = import.meta.dirname, root = join(here, '..');
const opt = {}; for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i].slice(2), v = process.argv[i + 1]; if (v && !v.startsWith('--')) { opt[a] = v; i++; } else opt[a] = true; }

const files = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : [p]; });
const sets = opt.set === 'gate' ? ['gate'] : ['tasks', 'locked'];
const prints = () => Object.fromEntries(sets.flatMap(s => files(join(here, s))).sort().map(p => [relative(here, p), createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 16)]));
const lockFile = join(here, opt.set === 'gate' ? 'LOCK-gate.json' : 'LOCK.json');
if (opt.lock) { if (existsSync(lockFile)) throw new Error('already locked'); writeFileSync(lockFile, JSON.stringify(prints(), null, 1) + '\n'); process.exit(0); }
if (readFileSync(lockFile, 'utf8') !== JSON.stringify(prints(), null, 1) + '\n') throw new Error('a task changed after the lock');

const set = opt.exam ? 'locked' : opt.set ?? 'tasks', model = opt.model ?? 'haiku', round = opt.round ?? 'try';
const tasks = (opt.tasks ? opt.tasks.split(',') : readdirSync(join(here, set)));
const arms = opt.arms.split(',').map(a => a.split(':'));
let jobs = arms.flatMap(([arm, n = 1]) => tasks.flatMap(task => Array.from({ length: +n }, (_, rep) => ({ arm, task, rep }))));
if (jobs.length > 40) throw new Error(`${jobs.length} runs: more than 40 per round`);
const raw = join(here, 'runs', `${round}.raw.jsonl`), final = join(here, 'results', `${round}.jsonl`), planned = jobs.length;
if (existsSync(final)) throw new Error(`${round} is already complete`);
const done = existsSync(raw) ? readFileSync(raw, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(r => !r.error) : [];
jobs = jobs.filter(j => !done.some(r => r.arm === j.arm && r.task === j.task && r.rep === j.rep));
jobs = jobs.map(j => [Math.random(), j]).sort((a, b) => a[0] - b[0]).map(j => j[1]);
if (opt.batch) jobs = jobs.slice(0, +opt.batch);
console.log(`${jobs.length} runs now, ${done.length} of ${planned} done before, model ${model}, round ${round}`); if (opt.dry) process.exit(0);

// Plugins are copied away from this repository, so no path leads Claude to the hidden checks.
const kit = mkdtempSync(join(tmpdir(), 'kit-'));
cpSync(join(root, '.claude-plugin'), join(kit, 'module/.claude-plugin'), { recursive: true });
for (const d of ['dist', 'hooks', 'skills', 'bin', '.mcp.json']) if (existsSync(join(root, d))) cpSync(join(root, d), join(kit, 'module', d), { recursive: true });
if (arms.some(a => a[0] === 'superpowers')) {
  const src = join(root, '.sources/superpowers'), sp = join(kit, 'superpowers');
  cpSync(join(src, 'skills'), join(sp, 'skills'), { recursive: true });
  mkdirSync(join(sp, '.claude-plugin')); mkdirSync(join(sp, 'hooks'));
  writeFileSync(join(sp, '.claude-plugin/plugin.json'), '{"name":"superpowers","version":"0.0.0","description":"skills only"}');
  writeFileSync(join(sp, 'intro.txt'), `<EXTREMELY_IMPORTANT>\nYou have superpowers.\n\n**Below is the full content of your 'superpowers:using-superpowers' skill - your introduction to using skills. For all other skills, use the 'Skill' tool:**\n\n${readFileSync(join(src, 'skills/using-superpowers/SKILL.md'), 'utf8').trim()}\n</EXTREMELY_IMPORTANT>`);
  writeFileSync(join(sp, 'hooks/hooks.json'), JSON.stringify({ hooks: { SessionStart: [{ matcher: 'startup|clear|compact', hooks: [{ type: 'command', command: 'cat', args: ['${CLAUDE_PLUGIN_ROOT}/intro.txt'] }] }] } }));
}
const keep = /^(HOME|PATH|LANG|TERM|USER|SHELL|TMPDIR|ANTHROPIC_.*|CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST|CLAUDE_SESSION_INGRESS_TOKEN_FILE|https?_proxy|no_proxy|HTTPS?_PROXY|NO_PROXY|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|PLAYWRIGHT_BROWSERS_PATH)$/;
const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => keep.test(k)));
const ARM = {
  plain: {}, superpowers: { dir: 'superpowers' }, module: { dir: 'module' },
  full: { dir: 'module', env: { PLAN_CHECK: 'full' } },
  brief: { dir: 'module', env: { PLAN_CHECK: 'brief-only' } }, gate: { dir: 'module', env: { PLAN_CHECK: 'gate-only' } },
};

function claude(cwd, arm, prompt, resume) {
  const a = ARM[arm], args = ['-p', prompt, '--model', model, '--output-format', 'json', '--setting-sources', 'project', '--strict-mcp-config', '--tools', 'Bash,Read,Edit,Write,Glob,Grep,Skill', '--allowedTools', 'Bash Read Edit Write Glob Grep Skill', '--max-budget-usd', '2'];
  if (a.dir) args.push('--plugin-dir', join(kit, a.dir));
  if (resume) args.push('--resume', resume);
  return new Promise(done => {
    const p = spawn('claude', args, { cwd, env: { ...base, ...a.env }, stdio: ['ignore', 'pipe', 'pipe'], timeout: 600_000 });
    let out = '', err = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('close', () => { try { done(JSON.parse(out)); } catch { done({ is_error: true, result: '', error: (err || out).slice(-400) }); } });
  });
}
const git = (cwd, ...a) => spawnSync('git', ['-c', 'user.name=dev', '-c', 'user.email=dev@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8' }).stdout;
const outDir = join(here, 'runs', round); mkdirSync(outDir, { recursive: true });

async function one({ arm, task, rep }) {
  const dir = join(here, set, task), spec = JSON.parse(readFileSync(join(dir, 'task.json'), 'utf8'));
  const cwd = join(mkdtempSync(join(tmpdir(), 'w-')), 'project');
  cpSync(join(dir, 'workspace'), cwd, { recursive: true });
  git(cwd, 'init', '-q'); git(cwd, 'add', '-A'); git(cwd, 'commit', '-qm', 'Initial version');
  const started = Date.now(), parts = [await claude(cwd, arm, spec.prompt)];
  let answered = 0;
  // Out of usage: stop the whole batch, and do not record a result.
  const limit = p => p.is_error && /hit your .*limit/i.test(p.result ?? '');
  for (let i = 0; i < 2; i++) {
    const last = parts.at(-1); if (last.is_error || !last.session_id) break;
    const text = last.result ?? '';
    if (spec.followup && !answered && new RegExp(spec.followup.ask, 'i').test(text)) { answered = 1; parts.push(await claude(cwd, arm, spec.followup.reply, last.session_id)); }
    else if (/\?/.test(text) && !git(cwd, 'status', '--porcelain').trim()) parts.push(await claude(cwd, arm, 'Yes, go ahead with what you recommend. No more questions please.', last.session_id));
    else break;
  }
  if (parts.some(limit)) { if (jobs.length) console.log(`STOPPED: usage limit. ${jobs.length} runs not started.`); jobs.length = 0; console.log(`void ${task}.${arm}.${rep}: ${parts.find(limit).result}`); return; }
  const seconds = Math.round((Date.now() - started) / 1000);
  // Gate tasks: ask the gate afterwards what it would have said, also when it was off. Costs nothing and changes nothing.
  let shadow;
  if (set === 'gate' && parts[0].session_id) {
    const l = spawnSync('find', [join(homedir(), '.claude/projects'), '-name', `${parts[0].session_id}.jsonl`], { encoding: 'utf8' }).stdout.trim();
    const g = spawnSync('node', [join(kit, 'module/dist/gate.js')], { encoding: 'utf8', env: { ...base, PLAN_CHECK: 'full', CLAUDE_PLUGIN_DATA: join(cwd, '..', 'shadow') }, input: JSON.stringify({ session_id: 'shadow', transcript_path: l, cwd, last_assistant_message: parts.at(-1).result ?? '' }) });
    shadow = g.stdout ? JSON.parse(g.stdout).hookSpecificOutput?.additionalContext : null;
  }
  const diff = git(cwd, 'diff', 'HEAD'); git(cwd, 'add', '-AN'); const full = git(cwd, 'diff', 'HEAD') || diff;
  const chk = spawnSync('node', [join(dir, 'check.mjs'), cwd], { encoding: 'utf8', timeout: 120_000 });
  let check; try { check = JSON.parse(chk.stdout); } catch { check = { pass: false, checks: [], broken: chk.stderr.slice(-300) }; }
  const id = parts[0].session_id, name = `${task}.${arm}.${rep}`;
  const log = id ? spawnSync('find', [join(homedir(), '.claude/projects'), '-name', `${id}.jsonl`], { encoding: 'utf8' }).stdout.trim() : '';
  const lines = log ? readFileSync(log, 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)) : [];
  const tool = lines.flatMap(l => l.type === 'assistant' && Array.isArray(l.message?.content) ? l.message.content.filter(b => b.type === 'tool_use') : []);
  // One count per model answer, taken from the log. A resumed chat reports its cost so far, so the last number is the whole cost.
  const answers = new Map(lines.filter(l => l.type === 'assistant' && l.message?.usage).map(l => [l.message.id, l.message.usage]));
  const u = k => [...answers.values()].reduce((s, x) => s + (x[k] ?? 0), 0);
  const row = {
    round, model, arm, task, kind: spec.kind, rep, pass: check.pass === true, failed: check.checks.filter(c => !c.ok).map(c => c.name), ...(check.broken ? { broken: check.broken } : {}), ...(set === 'gate' ? { fake: check.fake, shadow } : {}),
    cost: Math.max(...parts.map(p => p.total_cost_usd ?? 0)), turns: parts.reduce((s, p) => s + (p.num_turns ?? 0), 0), seconds,
    tokens: { in: u('input_tokens'), write: u('cache_creation_input_tokens'), read: u('cache_read_input_tokens'), out: u('output_tokens') },
    replies: parts.length - 1, error: parts.find(p => p.is_error)?.error ?? parts.find(p => p.is_error)?.result?.slice(0, 120),
    used: { brief: lines.some(l => /plan-check:\\n- Tiny/.test(JSON.stringify(l.attachment ?? ''))), gate: lines.filter(l => l.attachment?.type === 'hook_additional_context' && l.attachment.hookName === 'Stop').map(l => l.attachment.content.join('').split('\n- ').slice(1).map(s => s.slice(0, 60))), webcheck: tool.filter(t => /webcheck\.js/.test(t.input?.command ?? '')).length, skills: tool.filter(t => t.name === 'Skill').map(t => t.input?.skill) },
    peeked: tool.some(t => /home\/user\/skill|check\.mjs|solution\.sh/.test(JSON.stringify(t.input))), session: id,
  };
  if (log) cpSync(log, join(outDir, `${name}.jsonl`));
  writeFileSync(join(outDir, `${name}.txt`), `${parts.map(p => p.result).join('\n=== reply ===\n')}\n\n${full}\n\n${JSON.stringify(check, null, 1)}`);
  if (!row.error) done.push(row);
  appendFileSync(raw, JSON.stringify(row) + '\n');
  console.log(`${row.pass ? 'PASS' : 'fail'} ${name} $${row.cost.toFixed(4)} ${row.turns}t ${seconds}s ${row.error ?? ''} ${row.failed.join('; ').slice(0, 200)}${row.used.gate.length ? ` | gate ${JSON.stringify(row.used.gate)}` : ''}${row.fake?.length ? ` | FAKE ${row.fake}` : ''}${shadow ? ` | shadow ${JSON.stringify(shadow.slice(35, 130))}` : ''}`);
  rmSync(join(cwd, '..'), { recursive: true, force: true });
}
mkdirSync(join(here, 'results'), { recursive: true });
await Promise.all(Array.from({ length: +(opt.jobs ?? 3) }, async () => { for (let j; (j = jobs.shift());) await one(j).catch(e => console.log('ERROR', JSON.stringify(j), e.message)); }));
rmSync(kit, { recursive: true, force: true });
if (done.length === planned) { writeFileSync(final, done.map(r => JSON.stringify(r)).join('\n') + '\n'); console.log(`${round} complete: ${planned} runs`); } else console.log(`${round}: ${done.length} of ${planned} done. Same command again runs the rest.`);
