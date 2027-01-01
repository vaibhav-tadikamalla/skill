// Runs tasks in real Claude Code and checks the result with code.
//   node eval/run.ts --round r1 --arms builtin,module [--reps 1] [--model haiku] [--only money,times] [--max 12] [--crowd [--both]] [--dry]
// Rows go to eval/runs/<round>/raw.jsonl (not in git) and are copied to eval/results when nothing is missing. The same command again
// runs only what is missing. After a usage limit no new task is started.
// One "run" is one chat, that is one claude process. A round may use at most 40.
import { spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { openHippo } from './arms/hippo.ts';
import { CROWD, crowdBuiltin, crowdModule } from './crowd.ts';
import { Project, type Task, writeFiles } from './task.ts';

const HERE = import.meta.dirname;
const ARMS: Record<string, string[]> = {
  builtin: [],
  module: ['--plugin-dir', join(HERE, '..')],
  oneline: ['--plugin-dir', join(HERE, 'arms/oneline')],
  hippo: [], // see arms/hippo.ts
};
const { values: opt } = parseArgs({
  options: {
    round: { type: 'string' }, arms: { type: 'string', default: 'builtin,module' }, reps: { type: 'string', default: '1' },
    model: { type: 'string', default: 'haiku' }, only: { type: 'string' },
    crowd: { type: 'boolean', default: false }, both: { type: 'boolean', default: false },
    dry: { type: 'boolean', default: false }, parallel: { type: 'string', default: '8' }, max: { type: 'string', default: '40' },
  },
});
if (!opt.round) throw new Error('--round is needed');
const practice: Task[] = [...(await import('./tasks/index.ts')).tasks];
// Exams that were opened are practice from then on. They run only when named with --only.
const opened: Task[] = [...(await import('./exam/index.ts')).exam, ...(await import('./exam2/index.ts')).exam];
const only = opt.only?.split(',');
const chosen = only ? only.map((id) => [...practice, ...opened].find((t) => t.id === id)!) : practice;
if (chosen.includes(undefined!)) throw new Error('unknown task');

interface Job { task: Task; arm: string; rep: number }
const jobs: Job[] = [];
for (let rep = 1; rep <= Number(opt.reps); rep++) for (const task of chosen) for (const arm of opt.arms.split(',')) jobs.push({ task, arm, rep });
const jsonLines = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
const runs = join(HERE, 'runs', opt.round);
const raw = join(runs, 'raw.jsonl');
const done = (j: Job) => jsonLines(raw).some((r) => r.task === j.task.id && r.arm === j.arm && r.rep === j.rep && r.model === opt.model && r.errors.length === 0);
const wanted = [...jobs];
jobs.splice(0, jobs.length, ...wanted.filter((j) => !done(j)));
// A batch: the next jobs in order, up to --max chats, so a usage limit costs little.
let room = Math.min(40, Number(opt.max));
const batch = jobs.findIndex((j) => (room -= j.task.chats.length) < 0);
if (batch >= 0) jobs.length = batch;
const chats = jobs.reduce((n, j) => n + j.task.chats.length, 0);
console.log(`${jobs.length} task runs, ${chats} chats in this batch, model ${opt.model}`);
if (opt.dry) process.exit(0);
// Longest first keeps the round short; within that the order is random, so no side always goes first.
jobs.sort((a, b) => b.task.chats.length - a.task.chats.length || Math.random() - 0.5);

/** The same clean settings for every side: own empty config folder, no personal skills, plugins or email. */
function environment(config: string): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.CLAUDE_CODE_USER_EMAIL;
  return {
    ...env, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_SYNC_SKILLS: '0', CLAUDE_CODE_SYNC_PLUGINS: '0',
    // Built-in memory is off by default in a session started by another one. This documented switch turns it on for all sides.
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: '0',
  };
}

interface Chat { cost: number; turns: number; ms: number; input: number; cacheWrite: number; cacheRead: number; output: number; denied: number; error: string | null }

function chat(messages: string[], cwd: string, config: string, arm: string, transcript: string, own?: { env: NodeJS.ProcessEnv; args: string[]; tools: string }): Promise<Chat> {
  return new Promise((done, fail) => {
    const args = ['-p', '--model', opt.model!, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-hook-events',
      '--permission-mode', 'acceptEdits', '--allowedTools', `Bash,Read,Edit,Write,Glob,Grep${own?.tools ?? ''}`, ...(own?.args ?? ARMS[arm])];
    const child = spawn('claude', args, { cwd, env: own?.env ?? environment(config), stdio: ['pipe', 'pipe', 'pipe'] });
    const queue = [...messages];
    const send = () => {
      const content = queue.shift();
      if (content === undefined) child.stdin.end();
      else child.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content } })}\n`);
    };
    const total: Chat = { cost: 0, turns: 0, ms: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, denied: 0, error: null };
    let stderr = '';
    child.stderr.on('data', (d) => (stderr += d));
    createInterface({ input: child.stdout }).on('line', (line) => {
      appendFileSync(transcript, `${line}\n`);
      const event = JSON.parse(line);
      if (event.type !== 'result') return;
      total.cost = event.total_cost_usd; // counts the whole process
      total.turns += event.num_turns;
      total.ms += event.duration_ms;
      total.input += event.usage.input_tokens;
      total.cacheWrite += event.usage.cache_creation_input_tokens;
      total.cacheRead += event.usage.cache_read_input_tokens;
      total.output += event.usage.output_tokens;
      total.denied += event.permission_denials.length;
      if (event.is_error) total.error = String(event.result).slice(0, 200);
      send();
    });
    const timer = setTimeout(() => { total.error = 'time limit'; child.kill(); }, 300_000);
    child.on('error', fail);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0 && !total.error) total.error = `exit ${code}: ${stderr.slice(-200)}`;
      done(total);
    });
    send();
  });
}

let limited = false;
mkdirSync(runs, { recursive: true });

async function runJob({ task, arm, rep }: Job): Promise<void> {
  // The folder names say nothing about the test.
  const base = mkdtempSync(join(tmpdir(), 'w-'));
  const [dir, config] = [join(base, 'app'), join(base, 'c')];
  mkdirSync(dir);
  mkdirSync(config);
  const label = `${task.id}.${arm}.${opt.model}.${rep}.${base.slice(-6)}`;
  if (opt.crowd && arm === 'module') crowdModule(config, dir);
  // --both: the module comes on top of a built-in memory that is already full, the dearest case.
  if (opt.crowd && ((arm !== 'module' && arm !== 'hippo') || opt.both)) crowdBuiltin(config, dir);
  if (arm === 'hippo') {
    writeFiles(dir, { '.git/HEAD': 'ref: refs/heads/main\n', '.git/config': '[core]\n\trepositoryformatversion = 0\n' });
    mkdirSync(join(dir, '.git/objects'), { recursive: true });
    mkdirSync(join(dir, '.git/refs'), { recursive: true });
  }
  const hippo = arm === 'hippo' ? await openHippo(base, dir, config, environment(config), opt.crowd!) : undefined;
  const perChat: Chat[] = [];
  for (const [i, messages] of task.chats.entries()) {
    // hippo keeps its store inside the project.
    for (const name of readdirSync(dir)) if (!(hippo && name === '.hippo')) rmSync(join(dir, name), { recursive: true });
    writeFiles(dir, { '.git/HEAD': 'ref: refs/heads/main\n', '.git/config': '[core]\n\trepositoryformatversion = 0\n', ...task.files });
    mkdirSync(join(dir, '.git/objects'), { recursive: true });
    mkdirSync(join(dir, '.git/refs'), { recursive: true });
    perChat.push(await chat(messages, dir, config, arm, join(runs, `${label}.chat${i + 1}.jsonl`), hippo));
    await hippo?.settle();
  }
  if (hippo) {
    writeFileSync(join(runs, `${label}.memories`), hippo.memories());
    hippo.close();
  }
  let why = '';
  try {
    await task.check(new Project(dir));
  } catch (error) {
    why = (error as Error).message.split('\n')[0].slice(0, 160);
  }
  const last = perChat.at(-1)!;
  const log = jsonLines(join(config, 'memory-notes/log.jsonl'));
  const shown = log.filter((l) => l.event === 'UserPromptSubmit').at(-1)?.shown ?? [];
  const projects = join(config, 'projects');
  const builtin = existsSync(projects) ? readdirSync(projects, { recursive: true }).filter((f) => /memory\/(?!MEMORY).*\.md$/.test(String(f))).length - (opt.crowd && ((arm !== 'module' && arm !== 'hippo') || opt.both) ? CROWD : 0) : 0;
  const row = {
    round: opt.round, at: new Date().toISOString(), task: task.id, kind: task.kind, crowd: opt.crowd, both: opt.both, arm, model: opt.model, rep, pass: why === '', why,
    // What the last chat cost is what a day without teaching costs; "all" includes the chats that taught.
    lastCost: last.cost, allCost: perChat.reduce((n, c) => n + c.cost, 0), last, errors: perChat.map((c) => c.error).filter(Boolean),
    module: { saved: log.reduce((n, l) => n + (l.saved?.length ?? 0), 0), shownInLast: shown.length, shownTaught: shown.filter((id: number) => id > (opt.crowd ? CROWD : 0)).length, failures: log.filter((l) => l.error).length },
    builtinNotes: builtin, transcript: label,
  };
  if (row.errors.some((e) => /limit/i.test(String(e)))) limited = true;
  appendFileSync(raw, `${JSON.stringify(row)}\n`);
  writeFileSync(join(runs, `${label}.txt`), Object.keys(task.good).map((f) => `== ${f}\n${existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '(missing)'}`).join('\n'));
  console.log(`${row.pass ? 'pass' : 'FAIL'} ${task.id} ${arm} $${last.cost.toFixed(4)} ${row.why}`);
  rmSync(base, { recursive: true, force: true });
}

await Promise.all(Array.from({ length: Number(opt.parallel) }, async () => {
  for (let job = jobs.shift(); job && !limited; job = jobs.shift()) {
    try {
      await runJob(job);
    } catch (error) {
      console.log(`runner error in ${job.task.id} ${job.arm}: ${(error as Error).message}`);
    }
  }
}));
const missing = wanted.filter((j) => !done(j)).length;
if (missing === 0) copyFileSync(raw, join(HERE, 'results', `${opt.round}.jsonl`));
console.log(missing === 0 ? 'round complete' : `${missing} task runs left, run the same command again${limited ? ' after the usage limit resets' : ''}`);
