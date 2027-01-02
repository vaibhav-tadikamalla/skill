import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { extract } from '../src/extract.ts'
import { afterEdit } from '../src/edit.ts'
import { answer, BUDGET_CHARS, codeNames } from '../src/lookup.ts'
import { Seen } from '../src/session.ts'
import { projectRoot, Store } from '../src/store.ts'
import { Linker, mention } from '../src/uses.ts'
import { searchWords, words } from '../src/words.ts'

const CLI = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url))

function project(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-'))
  execFileSync('git', ['init', '-q'], { cwd: dir })
  const write = (p: string, s: string) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), s) }
  for (const [p, s] of Object.entries(files)) write(p, s)
  const root = projectRoot(dir)!
  const store = new Store(root, ':memory:')
  return { root, store, write, done: () => { store.close(); rmSync(dir, { recursive: true }) } }
}
const uses = (store: Store, name: string, path: string) => {
  const u = new Linker(store).uses(store.named(name).find(d => d.path === path)!)
  const at = (l: typeof u.sure) => l.map(x => `${x.path}:${x.line}`).sort()
  return { sure: at(u.sure), unsure: at(u.unsure), other: u.other }
}

test('splits names into words', () => {
  assert.equal(words('getUserByID'), 'get user by id getuserbyid')
  assert.deepEqual(searchWords('Where is the parseHTML function?'), ['parse', 'html', 'parsehtml'])
})

test('finds code names in a prompt', () => {
  assert.deepEqual(codeNames('Rename `Foo.bar()` and call loadUser or do_it() in src/a.ts, not JavaScript.'), ['Foo.bar', 'loadUser', 'do_it', 'JavaScript'])
})

test('reads TypeScript definitions and imports', async () => {
  const f = await extract('a.ts', `import D, { x as y } from './b'
/** Says hi. */
export class A { run(n: number) { return n } }
export const go = async () => 1
export * from './c'
const { q } = require('./d')`)
  assert.deepEqual(f.defs.map(d => `${d.kind} ${d.parent}.${d.name}:${d.line}`), ['class .A:3', 'method A.run:3', 'function .go:4'])
  assert.match(f.defs[0]!.doc, /Says hi/)
  assert.deepEqual(f.imports.map(i => `${i.local}<${i.imported}<${i.module}`), ['D<default<./b', 'y<x<./b', '*<*<./c', 'q<q<./d'])
})

test('reads Python definitions and imports', async () => {
  const f = await extract('a.py', `from .b import x as y, z
import os.path as p
@deco
def f(a,
      b):
    "Doc."
class C(Base):
    lim = 3
    async def m(self): pass
`)
  assert.deepEqual(f.defs.map(d => `${d.kind} ${d.parent}.${d.name}:${d.line}-${d.end}`), ['function .f:3-6', 'class .C:7-9', 'attribute C.lim:8-8', 'method C.m:9-9'])
  assert.deepEqual(f.imports.map(i => `${i.local}<${i.imported}<${i.module}`), ['y<x<.b', 'z<z<.b', 'p<*<os.path'])
})

test('ignores names in comments and strings', () => {
  assert.equal(mention('// call foo here', 'foo'), 'none')
  assert.equal(mention('x = "foo"', 'foo'), 'none')
  assert.equal(mention('x.foo()', 'foo'), 'member')
  assert.equal(mention('foo(x.foo)', 'foo'), 'plain')
})

test('links uses through re-exports, aliases and renames, and separates same names', async () => {
  const p = project({
    'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"], }, }, } // comment',
    'src/a.ts': 'export function load() {}\nload()',
    'src/index.ts': "export { load } from './a'",
    'src/b.ts': "import { load } from '@/index'\nload()",
    'src/c.ts': "import { load as get } from './a.js'\nget()",
    'src/d.ts': "import * as api from './index'\napi.load()",
    'src/e.ts': 'function load() {}\nload()',
    'src/f.ts': 'thing.load()',
    'src/g.ts': "import { load } from 'other-package'\nload()",
  })
  try {
    await p.store.refresh()
    const u = uses(p.store, 'load', 'src/a.ts')
    assert.deepEqual(u.sure, ['src/a.ts:2', 'src/b.ts:1', 'src/b.ts:2', 'src/c.ts:1', 'src/c.ts:2', 'src/d.ts:2', 'src/index.ts:1'])
    assert.ok(!u.unsure.some(x => /src\/[eg]\.ts/.test(x)), 'same name from elsewhere is left out')
  } finally { p.done() }
})

test('links Python imports', async () => {
  const p = project({
    'pkg/__init__.py': 'from .core import run\n', 'pkg/core.py': 'def run():\n    pass\n',
    'app.py': 'from pkg import run\nrun()\n', 'd.py': 'from pkg import core\ncore.run()\n', 'b.py': 'import pkg.core\npkg.core.run()\n', 'c.py': 'x.run()\n',
  })
  try {
    await p.store.refresh()
    const u = uses(p.store, 'run', 'pkg/core.py')
    assert.deepEqual(u.sure, ['app.py:1', 'app.py:2', 'b.py:2', 'd.py:2', 'pkg/__init__.py:1'])
    assert.deepEqual(u.unsure, ['c.py:1'])
  } finally { p.done() }
})

test('a method with the same name is not a use, and docs and comments are listed', async () => {
  const p = project({
    'src/a.ts': 'export function send() {}', 'README.md': 'Call send first.\n',
    'src/b.ts': "import { send } from './a'\nclass Box {\n  async send() {\n    return send()\n  }\n}\n// send is great",
  })
  try {
    await p.store.refresh()
    const u = new Linker(p.store).uses(p.store.named('send').find(d => d.path === 'src/a.ts')!)
    assert.deepEqual(u.sure.map(x => x.line), [1, 4])
    assert.deepEqual([u.other, u.text.length, u.docs.map(x => x.path)], [1, 1, ['README.md']])
    assert.match(answer(p.store, 'rename `send`'), /Complete: a whole-word grep/)
  } finally { p.done() }
})

test('finds code from plain words, by several agreeing words', async () => {
  const p = project({
    'src/hook.ts': '/** Turns the webhook off after too many failures. */\nexport function disableWebhook() { return failureRate > threshold }',
    ...Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`src/x${i}.ts`, `export function webhookThing${i}() { return ${i} }`])),
  })
  try {
    await p.store.refresh()
    assert.match(answer(p.store, 'What stops a webhook that keeps failing past the threshold?'), /disableWebhook at src\/hook\.ts:2\n2\texport function disableWebhook/)
  } finally { p.done() }
})

test('shows the code of a definition and around its callers exactly as on disk', async () => {
  const p = project({
    'src/a.ts': 'export function load(id: string) {\n\tif (!id) return null\n\treturn id\n}\n',
    'src/b.ts': "import { load } from './a'\n\nexport function show() {\n\tconst x = load('1')\n\treturn x ?? 'none'\n}\n",
  })
  try {
    await p.store.refresh()
    const a = answer(p.store, 'change `load`')
    assert.ok(a.includes('2\t\tif (!id) return null'), a)
    assert.ok(a.includes("4\t\tconst x = load('1')\n5\t\treturn x ?? 'none'"), a)
    // Changed on disk: the shown code changes with it.
    p.write('src/a.ts', 'export function load(id: string) {\n\treturn id + "new"\n}\n')
    await p.store.refresh()
    assert.match(answer(p.store, 'change `load`'), /id \+ "new"/)
  } finally { p.done() }
})

test('puts code under its own file name when two definitions share a name', async () => {
  const p = project({ 'src/a.ts': 'export function load() {\n  return "first"\n}\n', 'src/b.ts': 'export function load() {\n  return "second"\n}\n' })
  try {
    await p.store.refresh()
    const a = answer(p.store, 'change `load`')
    assert.match(a, /at src\/a\.ts:1-3[^\n]*\n1\t[^\n]*\n2\t  return "first"/)
    assert.match(a, /at src\/b\.ts:1-3[^\n]*\n1\t[^\n]*\n2\t  return "second"/)
  } finally { p.done() }
})

test('stays inside the budget when a request names many large functions', async () => {
  const names = ['loadOne', 'loadTwo', 'loadThree', 'loadFour']
  const body = '  console.log("some rather long line of code to fill the space")\n'.repeat(48)
  const p = project(Object.fromEntries(['a', 'b'].flatMap(d => names.map(n => [`src/${d}/${n}.ts`, `export function ${n}() {\n${body}}\n`]))))
  try {
    await p.store.refresh()
    const a = answer(p.store, `merge ${names.join(', ')}`)
    assert.ok(a.length < 9500, String(a.length))
    for (const n of names) assert.ok(a.includes(`src/a/${n}.ts`) && a.includes(`src/b/${n}.ts`), n)
  } finally { p.done() }
})

test('never answers from a stale index', async () => {
  const p = project({ 'a.ts': 'export function one() {}\n' })
  try {
    await p.store.refresh()
    p.write('a.ts', '\n\nexport function one() {}\n')
    await p.store.refresh()
    assert.equal(p.store.named('one')[0]!.line, 3)
    // Same size and same mtime right after indexing: only the "too recent to trust" rule catches it.
    const st = statSync(join(p.root, 'a.ts'))
    p.write('a.ts', '\n\nexport function two() {}\n')
    utimesSync(join(p.root, 'a.ts'), st.atime, st.mtime)
    await p.store.refresh()
    assert.equal(p.store.named('one').length, 0)
    assert.equal(p.store.named('two').length, 1)
    rmSync(join(p.root, 'a.ts'))
    await p.store.refresh()
    assert.equal(p.store.named('two').length, 0)
    assert.equal(answer(p.store, 'where is `two`?'), '')
  } finally { p.done() }
})

test('keeps answers inside the budget and free of control characters', async () => {
  const files: Record<string, string> = { 'src/core.ts': 'export function hot() {}\n', 'src/\u001b[31mevil\u202e.ts': "import { hot } from './core'\nhot()" }
  for (let i = 0; i < 300; i++) files[`src/user${i}.ts`] = "import { hot } from './core'\nexport const f = () => hot()\n"
  const p = project(files)
  try {
    await p.store.refresh()
    const a = answer(p.store, 'rename `hot`')
    assert.ok(a.length < BUDGET_CHARS + 400, String(a.length))
    assert.match(a, /not listed: \d+ more files/)
    assert.doesNotMatch(a, /[\u001b\u202e]/)
  } finally { p.done() }
})

test('does not follow links out of the project', async () => {
  const p = project({ 'a.ts': 'export const x = 1' })
  try {
    symlinkSync('/etc/hosts', join(p.root, 'leak.ts'))
    await p.store.refresh()
    assert.deepEqual(p.store.files, ['a.ts'])
  } finally { p.done() }
})

test('says nothing for prompts that are not about code', async () => {
  const p = project({ 'a.ts': 'export function parseThing() {}', 'b.ts': 'export function sendMail() {}' })
  try {
    await p.store.refresh()
    for (const q of ['commit and push', 'yes please', 'thanks, looks good']) assert.equal(answer(p.store, q), '')
  } finally { p.done() }
})

const hook = (cmd: string, input: string, env: Record<string, string> = {}) =>
  spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', CLI, cmd], { input, encoding: 'utf8', env: { ...process.env, CODE_MAP: '', ...env } })

test('the hook adds context, and stays quiet when small, off or broken', () => {
  const p = project({ 'a.ts': 'export function parseThing() {}' })
  const data = mkdtempSync(join(tmpdir(), 'code-map-data-'))
  const input = JSON.stringify({ cwd: p.root, prompt: 'what is parseThing?' })
  try {
    const on = hook('prompt', input, { CODE_MAP_DATA: data, CODE_MAP_MIN_FILES: '1' })
    const out = JSON.parse(on.stdout).hookSpecificOutput
    assert.equal(out.hookEventName, 'UserPromptSubmit')
    assert.match(out.additionalContext, /parseThing at a\.ts:1/)
    const start = (env: Record<string, string>) => hook('start', JSON.stringify({ cwd: p.root, source: 'clear' }), { CODE_MAP_DATA: data, ...env }).stdout
    assert.match(JSON.parse(start({ CODE_MAP_MIN_FILES: '1' })).hookSpecificOutput.additionalContext, /every step sends/)
    assert.equal(start({}), '', 'nothing in a small project')
    const quiet: [string, Record<string, string>][] = [
      [input, { CODE_MAP_DATA: data }], [input, { CODE_MAP_DATA: data, CODE_MAP: 'off' }],
      ['not json', { CODE_MAP_DATA: data }], ['', { CODE_MAP_DATA: data }],
      [input, { CODE_MAP_DATA: '/dev/null/x', CODE_MAP_MIN_FILES: '1' }],
      [JSON.stringify({ cwd: '/', prompt: 'x' }), { CODE_MAP_DATA: data }],
    ]
    for (const [i, env] of quiet) {
      const r = hook('prompt', i, env)
      assert.equal(r.status, 0); assert.equal(r.stdout, ''); assert.equal(r.stderr, '')
    }
  } finally { p.done(); rmSync(data, { recursive: true }) }
})

test('a chat is not shown the same code twice, and gets only what changed', async () => {
  const body = (x: string) => `export function load(id: string) {\n  const first = id.trim()\n  ${x}\n  return first\n}\n`
  const p = project({ 'src/a.ts': body('const second = 1'), 'src/b.ts': "import { load } from './a'\n\nexport const x = load('1')\n" })
  try {
    await p.store.refresh()
    const seen = new Seen()
    const ask = async () => { await p.store.refresh(); return answer(p.store, 'change `load`', seen) }
    assert.match(await ask(), /const first = id\.trim/)
    assert.equal(await ask(), '')
    p.write('src/a.ts', body('const second = 2'))
    const changed = await ask()
    assert.match(changed, /3\t  const second = 2/)
    assert.match(changed, /1 line shown above is no longer there/)
    assert.doesNotMatch(changed, /const first/)
    p.write('src/a.ts', body('const second = 1'))
    assert.match(await ask(), /const second = 1/)
    p.write('src/b.ts', "import { load } from './a'\n\nexport const x = load('1')\nexport const y = load('2')\n")
    const more = await ask()
    assert.match(more, /load\('2'\)/)
    assert.doesNotMatch(more, /const first/)
    seen.clear()
    assert.match(await ask(), /const first = id\.trim/)
  } finally { p.done() }
})

test('after an edit, copies of the old code and other callers are named once', async () => {
  const copy = (name: string) => `export function ${name}(rows: Row[]) {\n  const visible = rows.filter(isVisible)\n  const sorted = sortRowsByDate(visible)\n  return formatRows(sorted, 'short')\n}\n`
  const p = project({
    'src/a.ts': copy('listA'), 'src/b.ts': copy('listB'),
    'src/fmt.ts': 'export function formatRows(rows: Row[], style: string) {\n  return rows.map(style)\n}\n',
    'src/c.ts': "import { formatRows } from './fmt'\n\nexport const c = formatRows([], 'long')\n",
  })
  try {
    const edit = async (file: string, from: string, to: string, seen: Seen) => {
      const s = readFileSync(join(p.root, file), 'utf8')
      p.write(file, s.replace(from, to)); await p.store.refresh()
      return afterEdit(p.store, { file_path: join(p.root, file), old_string: from, new_string: to }, seen)
    }
    const seen = new Seen()
    const from = '  const sorted = sortRowsByDate(visible)', to = '  const sorted = sortRowsByDate(visible.slice())'
    assert.match(await edit('src/a.ts', from, to, seen), /similar code[^\n]*\n {4}src\/b\.ts:\d+ \(listB\)/)
    assert.equal(await edit('src/b.ts', from, to, seen), '')
    const sig = await edit('src/fmt.ts', 'formatRows(rows: Row[], style: string)', 'formatRows(rows: Row[], style: string, max: number)', new Seen())
    assert.match(sig, /formatRows is also used at:/)
    assert.match(sig, /src\/c\.ts:3/)
    assert.equal(afterEdit(p.store, { file_path: '/etc/hosts.py', old_string: 'a', new_string: 'b' }, seen), '')
  } finally { p.done() }
})
