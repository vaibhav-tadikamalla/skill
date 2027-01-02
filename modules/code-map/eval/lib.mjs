// Helpers for the hidden checks. A check runs inside the finished project copy; the first failure ends it.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const fail = (what, detail = '') => { console.log(`FAIL ${what} ${String(detail).slice(-1500)}`); process.exit(1) }
export const check = (what, ok) => { if (!ok) fail(what) }
export const read = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }
export const write = (f, s) => writeFileSync(f, s)
export const sh = (cmd, ...args) => {
  try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: 'pipe', maxBuffer: 1e8 }) } catch (e) { fail(`${cmd} ${args[0]} ${args[1] ?? ''}`, (e.stdout ?? '') + (e.stderr ?? '')) }
}
export const py = code => sh('python', '-c', code)
export const tsc = project => sh('node_modules/.bin/tsc', '--noEmit', '-p', project)
/** Type errors in the given folder only, for a project that has unrelated errors of its own. */
export const tscIn = (project, folder) => {
  let out = ''
  try { execFileSync('node_modules/.bin/tsc', ['--noEmit', '--incremental', 'false', '-p', project], { encoding: 'utf8', stdio: 'pipe', maxBuffer: 1e8 }) } catch (e) { out = e.stdout }
  const own = out.split('\n').filter(l => l.startsWith(folder))
  if (own.length) fail('type check', own.join('\n'))
}
export const vitest = (...args) => sh('node_modules/.bin/vitest', 'run', '--coverage.enabled=false', ...args)
/** Lines that match, untracked files included. */
export const grep = (re, ...paths) => {
  try { return execFileSync('git', ['grep', '-nP', '--untracked', re, '--', ...paths], { encoding: 'utf8', maxBuffer: 1e8 }).trim().split('\n') } catch (e) { if (e.status === 1) return []; throw e }
}
/** The last JSON object in the reply. */
export const answer = () => {
  const text = process.env.REPLY ?? ''
  for (let i = text.lastIndexOf('{'); i >= 0; i = text.lastIndexOf('{', i - 1)) {
    for (let j = text.lastIndexOf('}'); j > i; j = text.lastIndexOf('}', j - 1)) try { return JSON.parse(text.slice(i, j + 1)) } catch { /* keep looking */ }
    if (i === 0) break
  }
  fail('no JSON in the reply')
}
/** Puts the project's own version of these test files back, including tests that were removed for the task. */
export const restore = (...files) => { for (const f of files) writeFileSync(f, readFileSync(`${process.env.PRISTINE}/${f}`, 'utf8')) }
