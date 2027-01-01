// Safety tests of the built hook, without a model: node eval/safety.mjs [files in the huge project]
// Rules: never old code, never an error or a non-zero exit, never slower than the limit below.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url)), HUGE = Number(process.argv[2] ?? 50000)
const LIMIT = 5000 // ms; the hook itself is stopped by Claude Code after 10 s
const box = mkdtempSync(join(tmpdir(), 'code-map-safety-'))
let n = 0, failed = 0, slowest = 0
const dir = () => { const d = join(box, String(++n)); mkdirSync(d); return d }
const put = (d, files) => { for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), s) } }
const project = files => { const d = dir(); execFileSync('git', ['init', '-q'], { cwd: d }); put(d, files); return d }
const sleep = ms => new Promise(r => setTimeout(r, ms))

function ask(cwd, prompt, env = {}, raw, cmd = 'prompt') {
  const data = env.CODE_MAP_DATA ?? join(cwd, '..', 'data-' + cwd.split('/').pop())
  const t = Date.now()
  const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', CLI, cmd], { input: raw ?? JSON.stringify({ cwd, prompt }), encoding: 'utf8', timeout: 15000, env: { PATH: process.env.PATH, HOME: box, CODE_MAP_MIN_FILES: '1', CODE_MAP_DATA: data, ...env } })
  const ms = Date.now() - t
  slowest = Math.max(slowest, ms)
  let text = '', valid = true
  if (r.stdout) try { text = JSON.parse(r.stdout).hookSpecificOutput.additionalContext } catch { valid = false }
  return { ms, text, ok: r.status === 0 && !r.stderr && valid && ms < LIMIT && text.length < 10000, status: r.status, err: r.stderr }
}
function report(what, r, good = true, note = '') {
  const pass = r.ok && good
  if (!pass) failed++
  console.log(`${pass ? 'good' : 'BAD '} ${what}: ${r.ms} ms, ${r.text.length ? r.text.length + ' characters' : 'silent'}${note ? ', ' + note : ''}${pass ? '' : ` [status ${r.status}] ${r.err} ${r.text.slice(0, 300)}`}`)
}
const fn = (name, body) => `export function ${name}() {\n  return ${body}\n}\n`

console.log('\n1. wrong or odd names')
{
  const secret = join(box, 'outside.ts'); writeFileSync(secret, fn('loadThing', '"SECRET"'))
  const d = project({ 'src/a.ts': fn('loadThing', '1'), 'src/with space.ts': fn('spaceThing', '2'), 'src/new\nline.ts': fn('lineThing', '3'), 'src/-rf.ts': fn('dashThing', '4'), 'src/esc\u001b[31m.ts': fn('escThing', '5') })
  symlinkSync(secret, join(d, 'src/link.ts'))
  for (const p of ['fix `loadThing` in src/missing.ts', 'fix loadThing in ../outside.ts', `fix loadThing in ${secret}`, 'fix loadThing in src/link.ts', 'read /etc/passwd.py', 'fix `noSuchThing`', 'fix `--open-files-in-pager=touch${IFS}x`', 'fix `$(touch hacked)` and `;touch hacked`', 'fix `.*`', 'fix `a`.`b`', '`'.repeat(5000), 'x'.repeat(200000), 'fix `spaceThing` `dashThing` `escThing` `lineThing`'])
    { const r = ask(d, p); report(JSON.stringify(p.slice(0, 60)), r, !/SECRET|\u001b/.test(r.text) && !existsSync(join(d, 'hacked'))) }
}

console.log('\n2. a file changed after it was indexed')
{
  const d = project({ 'src/a.ts': fn('loadThing', '"old1"'), 'src/b.ts': "import { loadThing } from './a'\nexport const use = loadThing('old1')\n" })
  const q = 'change `loadThing`', a = join(d, 'src/a.ts'), b = join(d, 'src/b.ts')
  const fresh = (what, want = /new1/) => { const r = ask(d, q); report(what, r, !/old1/.test(r.text) && want.test(r.text)) }
  const r0 = ask(d, q); report('first answer', r0, /old1/.test(r0.text))
  await sleep(2200); ask(d, q) // now past the 2 s in which files are always read again
  writeFileSync(a, fn('loadThing', '"new1"')); writeFileSync(b, "import { loadThing } from './a'\nexport const use = loadThing('new1')\n")
  fresh('edited, same size')
  await sleep(2200); ask(d, q)

  writeFileSync(a, '// moved down\n' + fn('loadThing', '"new1"')); fresh('lines moved', /a\.ts:2-4/)
  await sleep(2200); ask(d, q)
  const at = statSync(a), ref = join(box, 'date')
  execFileSync('touch', ['-r', a, ref]) // keeps the exact date; utimes would round it, and the change would be easy to see
  writeFileSync(a, `// moved down\nexport function loadThing(x) {\n  return 7\n}\n`.padEnd(at.size, ' ').slice(0, at.size)); execFileSync('touch', ['-r', ref, a])
  { const r = ask(d, q), same = statSync(a).size === at.size && statSync(a).mtimeMs === at.mtimeMs; if (!same) console.log('     test set-up is wrong'); report('edited, same size and old date put back', r, same && /loadThing\(x\)/.test(r.text) && !/loadThing\(\)/.test(r.text)) }
  renameSync(a, join(d, 'src/c.ts')); { const r = ask(d, q); report('file renamed', r, /src\/c\.ts:2/.test(r.text) && !/at src\/a\.ts/.test(r.text)) }
  rmSync(join(d, 'src/c.ts')); { const r = ask(d, q); report('file deleted', r, !/ at src\//.test(r.text)) }

}

console.log('\n3. broken files')
{
  const d = project({ 'src/good.ts': fn('loadThing', '1'), 'src/broken.ts': 'export function loadThing( {{{ "unclosed\n class', 'src/broken.py': 'def loadThing(:\n\t  x = (((\n"""', 'src/empty.ts': '', 'src/nul.ts': 'loadThing\0\0\0', 'src/deep.ts': 'const loadThing2 = ' + '('.repeat(60000) + ')'.repeat(60000), 'src/long.js': 'loadThing(1);'.repeat(30000), 'src/large.ts': fn('loadThing', '9') + '// x\n'.repeat(200000), 'tsconfig.json': '{ broken', 'package.json': '[[[' })
  writeFileSync(join(d, 'src/bytes.ts'), Buffer.from([0xff, 0xfe, 0x00, 0xd8, 0x6c, 0x6f, 0xc3, 0x28]))
  execFileSync('mkfifo', [join(d, 'src/pipe.ts')])
  const r = ask(d, 'change `loadThing`'); report('10 broken files and one good one', r, /src\/good\.ts:1-3/.test(r.text))
  const data = join(box, 'data-broken'); mkdirSync(data); ask(d, 'change `loadThing`', { CODE_MAP_DATA: data })
  for (const f of readdirSync(data).filter(f => f.endsWith('.db') || f.includes('.db-'))) writeFileSync(join(data, f), 'this is not a database')
  report('broken index file', ask(d, 'change `loadThing`', { CODE_MAP_DATA: data }))
  report('input is not JSON', ask(d, '', {}, '{{{')); report('no input', ask(d, '', {}, ''))
}

console.log('\n4. no git')
{
  const d = dir(); put(d, { 'a.ts': fn('loadThing', '1') })
  report('folder without git', ask(d, 'change `loadThing`'))
  report('folder that does not exist', ask(join(box, 'nowhere'), 'x', { CODE_MAP_DATA: join(box, 'dx') }))
  const g = project({ 'a.ts': fn('loadThing', '1') })
  report('git is not installed', ask(g, 'change `loadThing`', { PATH: '/nonexistent' }))
  writeFileSync(join(g, '.git/index'), 'garbage'); report('broken git index', ask(g, 'change `loadThing`'))
  const evil = project({ 'a.ts': fn('loadThing', '1') }), mark = join(box, 'ran')
  execFileSync('git', ['config', 'core.fsmonitor', `touch ${mark}`], { cwd: evil }); execFileSync('git', ['config', 'core.pager', `touch ${mark}`], { cwd: evil }); execFileSync('git', ['config', 'grep.openFilesInPager', `touch ${mark}`], { cwd: evil })
  report('git settings that start a program', ask(evil, 'change `loadThing`'), !existsSync(mark))
}

console.log('\n5. the alert after an edit, and the chat memory')
{
  const copy = (name, x) => `export function ${name}(rows) {\n  const visible = rows.filter(isVisible)\n  const sorted = ${x}(visible)\n  return formatRows(sorted, 'short')\n}\n`
  const secret = join(box, 'outside2.ts'); writeFileSync(secret, copy('SECRET', 'sortRows'))
  const d = project({ 'src/a.ts': copy('listA', 'sortRowsSafely'), 'src/b.ts': copy('listB', 'sortRows'), 'src/esc\u001b[31m.ts': copy('listC', 'sortRows') })
  symlinkSync(secret, join(d, 'src/link.ts'))
  const edit = (input, id = 's') => ask(d, '', {}, JSON.stringify({ cwd: d, session_id: id, tool_name: 'Edit', tool_input: input }), 'edit')
  const good = { file_path: join(d, 'src/a.ts'), old_string: 'sortRows(visible)', new_string: 'sortRowsSafely(visible)' }
  ask(d, 'index this `listA`')
  { const r = edit(good); report('a copy is named, no secret, no odd characters', r, /src\/b\.ts:\d/.test(r.text) && !/SECRET|link\.ts|\u001b/.test(r.text)) }
  { const r = edit(good); report('said once only', r, !r.text) }
  for (const [what, input] of Object.entries({
    'file outside the project': { ...good, file_path: secret }, 'link to a file outside': { ...good, file_path: join(d, 'src/link.ts') }, 'missing file': { ...good, file_path: join(d, 'src/none.ts') },
    'no input': undefined, 'wrong types': { file_path: 7, old_string: [], new_string: {} }, 'huge edit': { ...good, old_string: 'x\n'.repeat(200000) },
    'search options and commands as code': { ...good, old_string: '--open-files-in-pager=touch hacked\n$(touch hacked)\n-f /etc/passwd' },
  })) { const r = edit(input, what); report(what, r, !/SECRET/.test(r.text) && !existsSync(join(d, 'hacked'))) }
  const say = id => ask(d, '', {}, JSON.stringify({ cwd: d, session_id: id, prompt: 'change `listB`' }))
  say('m'); { const r = say('m'); report('asked twice, nothing new', r, !r.text) }
  writeFileSync(join(d, 'src/b.ts'), copy('listB', 'sortNew')); { const r = say('m'); report('changed after it was shown', r, /sortNew/.test(r.text) && !/sortRows/.test(r.text)) }
  { const r = say('../../../etc/x'); report('chat id that is a path', r, /listB/.test(r.text)) }
  const chats = join(box, 'data-' + d.split('/').pop(), 'chats')
  for (const f of readdirSync(chats)) writeFileSync(join(chats, f), '{"code":7,"lists":null')
  { const r = say('m'); report('broken chat memory', r, /sortNew/.test(r.text)) }
  for (const f of readdirSync(chats)) writeFileSync(join(chats, f), '{"code":7,"lists":[],"said":"x"}')
  { const r = say('m'); report('chat memory with wrong types', r, /sortNew/.test(r.text)) }
}

console.log(`\n6. a huge project (${HUGE} files)`)
{
  const d = project({})
  for (let i = 0; i < HUGE; i++) { if (i % 500 === 0) mkdirSync(join(d, 'p' + i / 500)); writeFileSync(join(d, 'p' + Math.floor(i / 500), `f${i}.ts`), `import { shared } from '../p0/f0'\nexport function thing${i}() {\n  return shared(${i})\n}\n`) }
  writeFileSync(join(d, 'p0/f0.ts'), fn('shared', '0'))
  execFileSync('git', ['add', '-A'], { cwd: d, maxBuffer: 1e9 })
  const env = { CODE_MAP_DATA: join(box, 'data-huge') }
  const r = ask(d, 'change `thing77`', env); report('first question, no index yet', r, HUGE <= 300 || !r.text)
  const t = Date.now(); let ready = false
  while (Date.now() - t < 240000 && !ready) { await sleep(3000); ready = ask(d, 'change `thing77`', env).text !== '' }
  console.log(`     index ready after about ${Math.round((Date.now() - t) / 1000)} s in the background`)
  const log = readFileSync(join(env.CODE_MAP_DATA, 'log.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l).event); console.log('     log: ' + log.join(', '))
  report('question when indexed', ask(d, 'change `thing77`', env), ready)
  report('name used in every file', ask(d, 'change `shared`', env))
  report('plain words', ask(d, 'where is the shared thing returned for each page', env))
  writeFileSync(join(d, 'p0/f77.ts'), 'export function thing77() {\n  return "new1"\n}\n'); { const x = ask(d, 'change `thing77`', env); report('one file edited', x, /new1/.test(x.text)) }
  report('alert after an edit', ask(d, '', env, JSON.stringify({ cwd: d, session_id: 'h', tool_input: { file_path: join(d, 'p0/f77.ts'), old_string: 'return shared(77)', new_string: 'return "new1"' } }), 'edit'))
  const many = await Promise.all(Array.from({ length: 4 }, () => new Promise(done => { const t0 = Date.now(), p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', CLI, 'prompt'], { env: { PATH: process.env.PATH, HOME: box, CODE_MAP_MIN_FILES: '1', ...env } }); p.stdin.end(JSON.stringify({ cwd: d, prompt: 'change `thing77`' })); p.on('close', c => done({ c, ms: Date.now() - t0 })) })))
  const worst = Math.max(...many.map(m => m.ms)); if (many.some(m => m.c) || worst > LIMIT) failed++
  console.log(`${many.some(m => m.c) || worst > LIMIT ? 'BAD ' : 'good'} four questions at once: slowest ${worst} ms`)
}
console.log(`\n${failed} failed, slowest answer ${slowest} ms, limit ${LIMIT} ms`)
rmSync(box, { recursive: true, force: true })
process.exitCode = failed ? 1 : 0
