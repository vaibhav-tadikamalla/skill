// Runs whole Claude Code sessions on the tasks and records cost and pass/fail.
//   node eval/run.mjs setup                      fetch the projects, install what the checks need, build the rival
//   node eval/run.mjs verify [dev|exam] [task]     every check must fail untouched and pass on the reference solution
//   node eval/run.mjs prove                      right and wrong solutions against the corrected callers-django check
//   node eval/run.mjs regrade r1 r2 ...         rebuild finished answers from the logs and grade them with both checks
//   node eval/run.mjs run <round> [options]      --set dev --arms plain,codemap,codegraph:1 --reps 2 --model haiku --tasks a,b --skip task.arm.rep --max 10
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { commit, plant } from './plant.mjs'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url)), plugin = join(here, '..')
const work = process.env.EVAL_WORK || join(tmpdir(), 'code-map-eval')
const base = join(work, 'base'), venv = join(work, 'venv'), rival = join(work, 'codegraph')
const repos = JSON.parse(readFileSync(join(here, 'repos.json'), 'utf8'))
const sh = (cmd, args, opt = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1e9, ...opt })
const tasksOf = set => readdirSync(join(here, set)).filter(n => !n.includes('.')).map(name => ({ name, set, dir: join(here, set, name), ...JSON.parse(readFileSync(join(here, set, name, 'task.json'), 'utf8')) }))

function setup() {
  mkdirSync(base, { recursive: true })
  for (const [name, [repo, commit]] of Object.entries(repos)) {
    const d = join(base, name)
    if (existsSync(join(d, '.ready'))) continue
    sh('git', ['init', '-q', d]); sh('git', ['fetch', '-q', '--depth', '1', `https://github.com/${repo}`, commit], { cwd: d }); sh('git', ['checkout', '-q', 'FETCH_HEAD'], { cwd: d })
    if (name === 'nest') sh('npm', ['ci', '--ignore-scripts', '--legacy-peer-deps'], { cwd: d })
    if (name === 'typeorm') sh('npx', ['-y', 'pnpm@10', 'install', '--filter', 'typeorm...', '--ignore-scripts', '--config.manage-package-manager-versions=false', '--config.package-manager-strict=false', '--config.engine-strict=false'], { cwd: d })
    // Only the checks and Claude's own test runs need these. Install scripts stay off.
    if (name === 'hono') sh('npm', ['install', '--ignore-scripts', '--no-package-lock'], { cwd: d })
    if (name === 'core') sh('npx', ['-y', 'pnpm@10', 'install', '--ignore-scripts', '--config.manage-package-manager-versions=false'], { cwd: d })
    sh('git', ['checkout', '-q', '.'], { cwd: d })
    appendFileSync(join(d, '.git/info/exclude'), '.ready\n.codegraph/\nnode_modules\n__pycache__/\n')
    writeFileSync(join(d, '.ready'), '')
    console.log('ok', name)
  }
  if (!existsSync(venv)) {
    sh('python3', ['-m', 'venv', venv])
    sh(join(venv, 'bin/pip'), ['-q', 'install', 'pytest', 'cryptography', 'asgiref', 'sqlparse', 'scrapy', 'testfixtures', 'pytest-twisted', 'formerly'])
    sh(join(venv, 'bin/pip'), ['-q', 'install', ...readFileSync(join(here, 'python.txt'), 'utf8').trim().split('\n')])
    sh(join(venv, 'bin/pip'), ['-q', 'uninstall', '-y', 'scrapy', 'sphinx', 'wagtail'])
  }
  if (!existsSync(join(rival, 'dist/db/schema.sql'))) {
    const src = join(plugin, '.sources/codegraph')
    for (const f of ['src', 'scripts', 'package.json', 'package-lock.json', 'tsconfig.json']) cpSync(join(src, f), join(rival, f), { recursive: true })
    sh('npm', ['ci', '--ignore-scripts'], { cwd: rival }); sh('npx', ['tsc'], { cwd: rival }); sh('npm', ['run', '-s', 'copy-assets'], { cwd: rival })
  }
}

// Nested dependency folders are linked too.
const LINKED = { typeorm: ['packages/typeorm/node_modules'] }

let serial = 0
async function copy(task) {
  const { repo } = task
  const root = join(work, 'runs', `${process.pid}-${++serial}`), dir = join(root, 'app')
  mkdirSync(dir, { recursive: true })
  // node_modules is linked because it is large; everything else is a real copy with its dates kept.
  const entries = readdirSync(join(base, repo)).filter(f => f !== 'node_modules').map(f => join(base, repo, f))
  sh('cp', ['-a', '--reflink=auto', ...entries, dir])
  if (existsSync(join(base, repo, 'node_modules'))) symlinkSync(join(base, repo, 'node_modules'), join(dir, 'node_modules'))
  for (const sub of LINKED[repo] ?? []) { rmSync(join(dir, sub), { recursive: true, force: true }); symlinkSync(join(base, repo, sub), join(dir, sub)) }
  // A task may put its fault into the copy first. It goes into the last commit, so neither `git diff` nor the log shows it.
  if (existsSync(join(task.dir, 'plant.mjs'))) { const m = await import(join(task.dir, 'plant.mjs')); plant(dir, m); commit(dir, sh) }
  return { root, dir }
}
const cleanEnv = dir => ({ PATH: `${join(venv, 'bin')}:${process.env.PATH}`, HOME: process.env.HOME, LANG: 'C.UTF-8', PYTHONPATH: dir, PYTHONDONTWRITEBYTECODE: '1',
  // Django's parallel test runner can hang in a container when a worker dies.
  DJANGO_TEST_PROCESSES: '1' })

function verdict(task, dir, reply, file = 'check.mjs') {
  return new Promise(done => {
    const p = spawn(process.execPath, [join(task.dir, file)], { cwd: dir, env: { ...cleanEnv(dir), REPLY: reply, PRISTINE: join(base, task.repo) }, stdio: ['ignore', 'pipe', 'pipe'], timeout: 400000 })
    let text = ''
    p.stdout.on('data', d => text += d); p.stderr.on('data', d => text += d)
    p.on('close', code => done({ pass: code === 0, why: code === 0 ? '' : text.slice(-600) || `check ended with ${code}` }))
  })
}

async function pool(jobs, n) { await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) await jobs.shift()() })) }

async function verify(set, only) {
  await pool(tasksOf(set).filter(t => !only || t.name === only).map(t => async () => {
    const { root, dir } = await copy(t)
    const before = await verdict(t, dir, '')
    const { solve } = await import(join(t.dir, 'solution.mjs'))
    const reply = solve(dir, sh) ?? ''
    const after = await verdict(t, dir, reply)
    // With a planted fault, every solution that leaves out one of the places must fail as well.
    let partial = ''
    if (existsSync(join(t.dir, 'plant.mjs'))) {
      const m = await import(join(t.dir, 'plant.mjs'))
      await Promise.all(m.edits.map(async (_, i) => {
        const c = await copy(t)
        plant(c.dir, { edits: m.edits.filter((e, k) => k !== i) }, true)
        if ((await verdict(t, c.dir, '')).pass) { after.pass = false; after.why = `passes with place ${i + 1} left out` }
        rmSync(c.root, { recursive: true, force: true })
      }))
      partial = `  ${m.edits.length} incomplete solutions tried`
    }
    console.log(`${!before.pass && after.pass ? 'good' : 'BAD '} ${t.name}  untouched: ${before.why.split('\n')[0].slice(0, 90)}  solved: ${after.pass ? 'pass' : after.why}${partial}`)
    rmSync(root, { recursive: true })
  }), 4)
}

const ARMS = {
  plain: () => ({ args: [], env: {} }),
  // The version shipped before this round, unpacked from its tag.
  v1: (dir, root) => ARMS.codemap(dir, root, join(work, 'plugin-v1')),
  codemap: (dir, root, p = join(work, 'plugin')) => {
    const env = { CODE_MAP_DATA: join(root, 'map'), ...(process.env.CODE_MAP_MIN_FILES ? { CODE_MAP_MIN_FILES: process.env.CODE_MAP_MIN_FILES } : {}) }
    // A real project is not seconds old: files younger than two seconds count as unsettled and would all be read again.
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2500)
    sh(process.execPath, ['--disable-warning=ExperimentalWarning', join(p, 'dist/cli.mjs'), 'index', dir], { env: { ...cleanEnv(dir), ...env } })
    return { args: ['--plugin-dir', p], env, used: log => existsSync(join(root, 'map/log.jsonl')) && /"chars":[1-9]/.test(readFileSync(join(root, 'map/log.jsonl'), 'utf8')) }
  },
  // Approach A from docs/DESIGN.md: a fixed text at session start and nothing else.
  hint: (dir, root) => {
    const text = readFileSync(join(here, 'hint.txt'), 'utf8')
    writeFileSync(join(root, 'hint.json'), JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } }))
    writeFileSync(join(root, 'hook.json'), JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: `cat "${join(root, 'hint.json')}"` }] }] } }))
    return { args: ['--settings', join(root, 'hook.json')], env: {}, used: log => log.includes('"hook_response"') }
  },
  // The map and the hint together: shows whether the map adds anything to the hint.
  both: (dir, root) => {
    const h = ARMS.hint(dir, root), m = ARMS.codemap(dir, root)
    return { args: [...h.args, ...m.args], env: m.env, used: m.used }
  },
  codegraph: (dir, root) => {
    const bin = join(rival, 'dist/bin/codegraph.js'), env = { DO_NOT_TRACK: '1', CODEGRAPH_TELEMETRY: '0' }
    sh(process.execPath, [bin, 'init', dir], { env: { ...cleanEnv(dir), ...env } })
    writeFileSync(join(root, 'mcp.json'), JSON.stringify({ mcpServers: { codegraph: { command: process.execPath, args: [bin, 'serve', '--mcp'], env } } }))
    writeFileSync(join(root, 'hook.json'), JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [{ type: 'command', command: `"${process.execPath}" "${bin}" prompt-hook` }] }] } }))
    return {
      args: ['--mcp-config', join(root, 'mcp.json'), '--settings', join(root, 'hook.json'), '--allowedTools', 'mcp__codegraph'], env,
      used: log => /"name":"mcp__codegraph/.test(log) || log.split('\n').some(l => l.includes('"hook_response"') && l.includes('UserPromptSubmit') && /codegraph/i.test(JSON.parse(l).output ?? '')),
    }
  },
}

// A saved build of the plugin in $EVAL_WORK/builds/<name> can be measured under its own name.
const armOf = name => ARMS[name] ?? ((dir, root) => ARMS.codemap(dir, root, join(work, 'builds', name)))

function claude(prompt, dir, root, model, arm) {
  mkdirSync(join(root, 'cfg'), { recursive: true })
  const args = ['-p', prompt, '--model', model, '--effort', 'medium', '--output-format', 'stream-json', '--verbose', '--include-hook-events',
    '--setting-sources', '', '--strict-mcp-config', '--permission-mode', 'acceptEdits', '--allowedTools', 'Bash', 'Read', 'Edit', 'Write', 'Grep', 'Glob',
    '--disallowedTools', 'Agent', 'Task', 'WebFetch', 'WebSearch', '--max-budget-usd', '3', ...arm.args]
  const env = { ...cleanEnv(dir), CLAUDE_CONFIG_DIR: join(root, 'cfg'), ...(process.env.ANTHROPIC_BASE_URL ? { ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL } : {}), ...arm.env }
  return new Promise(done => {
    const p = spawn('claude', args, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    const timer = setTimeout(() => p.kill('SIGKILL'), 900000)
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d)
    p.on('close', () => { clearTimeout(timer); done({ out, err }) })
  })
}

async function run(round, o) {
  const p = join(work, 'plugin')
  rmSync(p, { recursive: true, force: true })
  for (const f of ['.claude-plugin', 'hooks', 'dist', 'skills', '.mcp.json']) if (existsSync(join(plugin, f))) cpSync(join(plugin, f), join(p, f), { recursive: true })
  const names = o.tasks?.split(','), arms = o.arms.split(',')
  // Raw rows go to an ignored folder while the round runs; copy the file to results/ when it ends.
  mkdirSync(join(here, 'work'), { recursive: true })
  const file = join(here, 'work', `${round}.jsonl`), logs = join(work, 'logs', round)
  // An interrupted round continues: runs that already have a row are not repeated.
  const have = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).map(r => `${r.task}.${r.arm}.${r.rep}`) : [])
  const jobs = [], skip = o.skip?.split(',') ?? []
  for (const t of tasksOf(o.set)) if (!names || names.includes(t.name)) for (const a of arms) {
    const [arm, reps = o.reps] = a.split(':')
    for (let rep = 1; rep <= Number(reps); rep++) if (!skip.includes(`${t.name}.${arm}.${rep}`) && !have.has(`${t.name}.${arm}.${rep}`)) jobs.push({ t, arm, rep })
  }
  for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]] }
  if (o.max) jobs.splice(Number(o.max))
  mkdirSync(logs, { recursive: true }); mkdirSync(join(here, 'results'), { recursive: true })
  console.log(`${jobs.length} measured runs`)
  let limit = ''
  await pool(jobs.map(({ t, arm, rep }) => async () => {
    if (limit) return
    const { root, dir } = await copy(t)
    const t0 = Date.now(), a = armOf(arm)(dir, root), setupMs = Date.now() - t0
    const { out, err } = await claude(t.prompt, dir, root, o.model, a)
    const id = `${t.name}.${arm}.${rep}`
    writeFileSync(join(logs, id + '.jsonl'), out)
    const last = out.trim().split('\n').reverse().map(l => { try { return JSON.parse(l) } catch { return {} } }).find(l => l.type === 'result')
    // A usage limit says nothing about the arm: record no row, start nothing more, and let the same command resume later.
    if (last?.api_error_status === 429) { limit ||= last.result; rmSync(root, { recursive: true, force: true }); return }
    const v = last && !last.is_error ? await verdict(t, dir, last.result ?? '') : { pass: false, why: 'no result: ' + (last?.result ?? err).slice(-300) }
    // A corrected check may sit beside a locked one that turned out wrong; both results are kept.
    const fixed = existsSync(join(t.dir, 'check-fixed.mjs')) ? (await verdict(t, dir, last?.result ?? '', 'check-fixed.mjs')).pass : v.pass
    const u = last?.usage ?? {}
    if (!last) {
      const use = new Map(out.split('\n').map(l => { try { return JSON.parse(l) } catch { return {} } }).filter(d => d.type === 'assistant').map(d => [d.message.id, d.message.usage]))
      const sum = k => [...use.values()].reduce((n, x) => n + (x[k] ?? 0), 0)
      Object.assign(u, { input_tokens: sum('input_tokens'), cache_creation_input_tokens: sum('cache_creation_input_tokens'), cache_read_input_tokens: sum('cache_read_input_tokens'), output_tokens: sum('output_tokens') })
    }
    const row = { round, task: t.name, kind: t.kind, arm, rep, model: o.model, pass: v.pass, pass_fixed: fixed, cost: last?.total_cost_usd ?? null, turns: last?.num_turns ?? null, ms: last?.duration_ms ?? Date.now() - t0, setup_ms: setupMs,
      input: u.input_tokens, cache_write: u.cache_creation_input_tokens, cache_read: u.cache_read_input_tokens, output: u.output_tokens, used: a.used ? a.used(out) : null, ...(v.pass ? {} : { why: v.why.slice(0, 400) }) }
    appendFileSync(file, JSON.stringify(row) + '\n')
    console.log(`${v.pass ? 'pass' : 'FAIL'} ${id} $${row.cost?.toFixed(4)} ${row.turns} turns ${Math.round(row.ms / 1000)}s${row.used === false ? ' NOT USED' : ''} ${v.pass ? '' : row.why.split('\n')[0].slice(0, 120)}`)
    spawnSync('pkill', ['-f', `${rival}/.*${dir}`])
    rmSync(root, { recursive: true, force: true })
  }), Number(o.jobs))
  if (limit) { console.log(`STOPPED: ${limit}. Run the same command again later.`); process.exitCode = 1 }
}

const djangoTask = () => tasksOf('dev').find(t => t.name === 'callers-django')

async function prove() {
  const t = djangoTask(), { solve } = await import(join(t.dir, 'solution.mjs'))
  const edit = (f, from, to) => dir => { const p = join(dir, f), s = readFileSync(p, 'utf8'); if (!s.includes(from)) throw new Error('nothing to change in ' + f); writeFileSync(p, s.replace(from, to)) }
  const test = body => edit('tests/utils_tests/test_http.py', 'class HttpDateProcessingTests(unittest.TestCase):\n', `class HttpDateProcessingTests(unittest.TestCase):\n    def test_old_style(self):\n${body}\n`)
  const cases = [
    ['right: solution as is', true, []],
    ['right: also tests that a positional call raises TypeError', true, [test('        with self.assertRaises(TypeError):\n            http_date(0)')]],
    ['wrong: one caller in the code left as it was', false, [edit('django/views/static.py', 'http_date(epoch_seconds=', 'http_date(')]],
    ['wrong: one caller in the tests left as it was', false, [edit('tests/view_tests/tests/test_static.py', 'http_date(epoch_seconds=', 'http_date(')]],
    ['wrong: positional call hidden in assertRaises(Exception)', false, [test('        with self.assertRaises(Exception):\n            http_date(0)')]],
    ['wrong: argument still optional', false, [edit('django/utils/http.py', '(*, epoch_seconds)', '(*, epoch_seconds=None)')]],
  ]
  await pool(cases.map(([label, want, edits]) => async () => {
    const { root, dir } = await copy(t)
    solve(dir, sh); for (const e of edits) e(dir)
    const [old, now] = [await verdict(t, dir, ''), await verdict(t, dir, '', 'check-fixed.mjs')]
    console.log(`${now.pass === want ? 'good' : 'BAD '} ${label}: locked check ${old.pass ? 'pass' : 'fail'}, corrected check ${now.pass ? 'pass' : 'fail'}`)
    rmSync(root, { recursive: true, force: true })
  }), 4)
}

async function regrade(rounds) {
  const t = djangoTask(), file = join(here, 'results', 'regrade.jsonl')
  // Answers graded before are kept; only missing ones are rebuilt.
  const kept = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []
  const jobs = rounds.flatMap(round => readFileSync(join(here, 'results', round + '.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(r => r.task === t.name))
    .filter(r => !kept.some(k => k.round === r.round && k.arm === r.arm && k.rep === r.rep))
  const out = [...kept]
  await pool(jobs.map(r => async () => {
    const { root, dir } = await copy(t)
    const log = readFileSync(join(work, 'logs', r.round, `${r.task}.${r.arm}.${r.rep}.jsonl`), 'utf8').trim().split('\n').map(l => JSON.parse(l))
    const old = log.find(d => d.type === 'system' && d.subtype === 'init').cwd
    const parts = log.flatMap(d => ['assistant', 'user'].includes(d.type) && Array.isArray(d.message.content) ? d.message.content : [])
    const failed = new Set(parts.filter(b => b.type === 'tool_result' && b.is_error).map(b => b.tool_use_id))
    let missed = 0
    for (const b of parts.filter(b => b.type === 'tool_use')) {
      const i = JSON.parse(JSON.stringify(b.input).replaceAll(old, dir))
      if (b.name === 'Bash') await new Promise(done => spawn('bash', ['-c', i.command], { cwd: dir, env: cleanEnv(dir), stdio: 'ignore', timeout: 400000 }).on('close', done))
      if (failed.has(b.id)) continue
      if (b.name === 'Write') writeFileSync(i.file_path, i.content)
      if (b.name === 'Edit') {
        const s = readFileSync(i.file_path, 'utf8')
        if (!s.includes(i.old_string)) { missed++; continue }
        writeFileSync(i.file_path, i.replace_all ? s.replaceAll(i.old_string, () => i.new_string) : s.replace(i.old_string, () => i.new_string))
      }
    }
    const [before, after] = [await verdict(t, dir, ''), await verdict(t, dir, '', 'check-fixed.mjs')]
    const row = { round: r.round, task: r.task, arm: r.arm, rep: r.rep, recorded: r.pass, before: before.pass, after: after.pass, missed_edits: missed, ...(after.pass ? {} : { why: after.why.slice(-300) }) }
    out.push(row); console.log(JSON.stringify(row))
    rmSync(root, { recursive: true, force: true })
  }), 4)
  writeFileSync(file, out.sort((a, b) => `${a.round}${a.arm}${a.rep}`.localeCompare(`${b.round}${b.arm}${b.rep}`)).map(r => JSON.stringify(r) + '\n').join(''))
}

const [cmd, name, ...rest] = process.argv.slice(2)
if (cmd === 'setup') setup()
if (cmd === 'verify') await verify(name ?? 'dev', rest[0])
if (cmd === 'prove') await prove()
if (cmd === 'regrade') await regrade([name, ...rest])
if (cmd === 'run') {
  const o = { set: 'dev', arms: 'plain,codemap', reps: '1', model: 'haiku', jobs: '4' }
  for (let i = 0; i < rest.length; i += 2) o[rest[i].slice(2)] = rest[i + 1]
  await run(name, o)
}
// A prepared copy of one development task, to look at by hand: node eval/run.mjs copy <task>
if (cmd === 'copy') console.log((await copy(tasksOf('dev').find(t => t.name === name))).dir)
