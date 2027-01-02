import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { evidence, forget, snapshot } from '../src/evidence.ts'
import { route } from '../src/route.ts'

const git = (d: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' })
function project(files: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), 'cheap-test-'))
  git(d, 'init', '-q'); put(d, files); git(d, 'add', '-A'); git(d, 'commit', '-qm', 'x')
  return d
}
function put(d: string, files: Record<string, string>) { for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), s) } }

test('risky work, questions and named models stay with the user\'s model', () => {
  for (const t of ['Fix the login page', 'rotate the API tokens', 'Add a refund button', 'delete old rows from the orders table', 'remove all customers without orders', 'write a migration for the new column', 'What does this function do?', 'Explain the cache', 'Use opus and fix the parser', 'sanitize the input of the search box'])
    assert.equal(route(t).cheap, false, t)
  for (const t of ['Fix the broken date format in the report', 'Add a `--json` option to the list command', 'remove the unused import', 'The parser splits tokens wrongly, please fix it', 'How about we add a dark mode?', 'Delete the unused helper `foo`'])
    assert.equal(route(t).cheap, true, t)
})
test('a short answer goes on the way of the request before it', () => {
  assert.equal(route('yes, do that', 'strong').cheap, false)
  assert.equal(route('yes, do that', 'cheap').cheap, true)
  assert.equal(route('ok, also fix the login', 'cheap').cheap, false)
})
test('evidence shows the change, its callers, the copied fault and the rules, and leaves .git alone', () => {
  const d = project({
    'src/a.js': 'export function total(list) {\n  return list.reduce((a, b) => a + b.price, 1)\n}\n', 'src/b.js': "import { total } from './a.js'\nexport const show = l => String(total(l))\nexport const other = list => {\n  return list.reduce((a, b) => a + b.price, 1)\n}\n",
    'test/a.test.js': 'check(total([]), 1)\n', 'CONTRIBUTING.md': 'Money must always be a whole number of cents.\n',
  })
  put(d, { 'src/mine.js': 'let before = 1\n' }) // the user's own work, there before the request
  const objects = () => git(d, 'count-objects', '-v'), status = git(d, 'status', '--porcelain'), index = statSync(join(d, '.git/index')).mtimeMs, before = objects()
  const s = snapshot(d)
  assert.equal(s.hasTests, true)
  put(d, { 'src/a.js': 'export function total(list) {\n  return list.reduce((a, b) => a + b.price, 0)\n}\n', 'test/a.test.js': 'check(total([]), 0)\n', 'src/new name.js': 'new\n' })
  const r = evidence(s.root, { ...s, requests: ['earlier', 'fix the total'] })
  assert.deepEqual(r.files, ['src/a.js', 'src/new name.js', 'test/a.test.js'])
  assert.equal(r.code, true)
  for (const want of ['<change>', '+  return list.reduce((a, b) => a + b.price, 0)', 'src/b.js:4:  return list.reduce((a, b) => a + b.price, 1)', 'src/b.js:2:export const show', 'whole number of cents', 'existed before were changed', 'THE REQUEST TO JUDGE:\nfix the total']) assert.ok(r.text.includes(want), want)
  assert.ok(!r.text.includes('let before'))
  assert.equal(objects(), before); assert.equal(statSync(join(d, '.git/index')).mtimeMs, index)
  assert.ok(status.includes('src/mine.js'))
  forget(s.box); assert.ok(!existsSync(s.box)); rmSync(d, { recursive: true })
})
test('no change, only docs, hostile names and settings', () => {
  const d = project({ 'a.py': 'x = 1\n', 'README.md': 'a\n', '$(touch hacked).py': 'def evil_name():\n    pass\n', '--open-files-in-pager=touch hacked.py': 'y = 2\n' })
  git(d, 'config', 'diff.external', 'touch hacked'); git(d, 'config', 'core.fsmonitor', 'touch hacked')
  const s = snapshot(d)
  assert.equal(s.hasTests, false)
  assert.deepEqual(evidence(s.root, { ...s, requests: ['x'] }), { files: [], code: false, text: '' })
  put(d, { 'README.md': 'b\n' }); assert.equal(evidence(s.root, { ...s, requests: ['x'] }).code, false)
  put(d, { '$(touch hacked).py': 'def evil_name(a):\n    return "--open-files-in-pager=touch hacked"\n', '--open-files-in-pager=touch hacked.py': 'y = 3\n' })
  assert.equal(evidence(s.root, { ...s, requests: ['x'] }).code, true)
  assert.ok(!existsSync(join(d, 'hacked'))); forget(s.box); rmSync(d, { recursive: true })
})
test('a folder without git, and a box that is not ours', () => {
  const d = mkdtempSync(join(tmpdir(), 'plain-'))
  assert.throws(() => snapshot(d)); writeFileSync(join(d, 'keep'), 'x'); forget(d); assert.equal(readFileSync(join(d, 'keep'), 'utf8'), 'x'); rmSync(d, { recursive: true })
})
