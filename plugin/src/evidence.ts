// What a reviewer needs to judge a finished change without opening files itself: only code collects it, no model.
// The project's own .git is never written: index and new objects live in a folder of their own.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const CODE = /\.(py|[cm]?[jt]sx?|vue|svelte|go|rs|java|kt|rb|php|cs|c|cc|cpp|h|hpp|swift|scala|sh|sql|ex|exs|lua|dart)$/i
export const isTest = (f: string) => /(^|[/_.-])(tests?|specs?|__tests__)([/_.-]|$)/i.test(f) || /[a-z]Tests?\.\w+$/.test(f)
const SAFE = ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.quotePath=false', '-c', 'diff.external=', '-c', 'core.pager=cat']

function git(root: string, args: string[], box?: string): string {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', ...(box ? { GIT_INDEX_FILE: join(box, 'index'), GIT_OBJECT_DIRECTORY: join(box, 'objects'), GIT_ALTERNATE_OBJECT_DIRECTORIES: objects(root) } : {}) }
  try { return execFileSync('git', [...SAFE, ...args], { cwd: root, encoding: 'utf8', env, maxBuffer: 64 << 20, timeout: 20_000, stdio: ['ignore', 'pipe', 'ignore'] }) } catch (e) {
    const x = e as { status?: number; stdout?: string }
    if (x.status === 1) return x.stdout ?? '' // grep: nothing found
    throw e
  }
}
const objects = (root: string) => resolve(root, execFileSync('git', ['rev-parse', '--git-path', 'objects'], { cwd: root, encoding: 'utf8' }).trim())
const tree = (root: string, box: string) => { git(root, ['add', '-A', '--', '.'], box); return git(root, ['write-tree'], box).trim() }

export function snapshot(cwd: string): { root: string; box: string; tree: string; hasTests: boolean } {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\n$/, '')
  const box = mkdtempSync(join(tmpdir(), 'thrifty-'))
  mkdirSync(join(box, 'objects'))
  const index = resolve(root, execFileSync('git', ['rev-parse', '--git-path', 'index'], { cwd: root, encoding: 'utf8' }).trim())
  if (existsSync(index)) copyFileSync(index, join(box, 'index'))
  const now = tree(root, box)
  return { root, box, tree: now, hasTests: git(root, ['ls-files', '-z'], box).split('\0').some(f => CODE.test(f) && isTest(f)) }
}

const cut = (s: string, n: number, what = 'cut here') => s.length <= n ? s : `${s.slice(0, n)}\n[${what}: ${s.length - n} more characters]`
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z_]{5,}/g) ?? [])

/** The project's written rules. Long guides are thinned to the paragraphs that order something or share words with the work. */
function rules(root: string, about: string, max = 9000): string {
  const found: string[] = []
  for (const sub of ['', 'docs/', 'doc/', '.github/']) {
    let names: string[] = []
    try { names = readdirSync(join(root, sub)) } catch { continue }
    for (const n of names.sort()) if (/^(contributing|agents|claude|style|styleguide|conventions|guidelines|rules|hacking|development|coding)[\w.-]*\.(md|rst|txt|adoc)$/i.test(n)) found.push(sub + n)
  }
  const known = words(about), out: string[] = []
  const share = Math.floor(max / Math.max(1, Math.min(found.length, 4)))
  for (const f of found.slice(0, 4)) {
    let s = ''
    try { s = readFileSync(join(root, f), 'utf8') } catch { continue }
    if (s.length > share) {
      const parts = s.split(/\n\s*\n/).map((p, i) => ({ p, i, v: (/\b(must|never|always|should|do not|don't|required?|only)\b/i.test(p) ? 3 : 0) + [...words(p)].filter(w => known.has(w)).length - p.length / 800 }))
      let room = share
      s = parts.sort((a, b) => b.v - a.v).filter(x => x.v > 0 && (room -= x.p.length + 2) > 0).sort((a, b) => a.i - b.i).map(x => x.p).join('\n\n')
    }
    if (s.trim()) out.push(`--- ${f}\n${s.trim()}`)
  }
  return out.join('\n\n')
}

/** Names that the change defines or stands in, taken from the changed lines and from git's own function headings. */
function names(diff: string): string[] {
  const out = new Map<string, number>()
  const add = (n: string | undefined, v: number) => { if (n && n.length > 3 && !/^(self|this|return|const|function|async|class|constructor|__init__|test\w*)$/i.test(n)) out.set(n, (out.get(n) ?? 0) + v) }
  for (const l of diff.split('\n')) {
    const at = /^@@.*@@\s*(.*)$/.exec(l)?.[1], changed = /^[-+](?![-+])(.*)$/.exec(l)?.[1]
    for (const [s, v] of [[at, 1], [changed, 3]] as const) if (s) {
      add(/\b(?:def|class|function\*?|fn|func|interface|type|struct)\s+([A-Za-z_$][\w$]*)/.exec(s)?.[1], v)
      add(/^\s*(?:export\s+)?(?:const|let|var|[A-Z_]{4,}\s*=)\s*([A-Za-z_$][\w$]*)/.exec(s)?.[1], v)
      add(/^\s*(?:(?:public|private|static|async|get|set)\s+)*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/.exec(s)?.[1], v)
    }
  }
  return [...out].sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 8)
}

export interface Ask { box: string; tree: string; requests: string[]; test?: string; reply?: string }

export function evidence(root: string, a: Ask): { files: string[]; code: boolean; text: string } {
  const now = tree(root, a.box), d = (...x: string[]) => git(root, ['diff', '--no-color', '--no-ext-diff', '--no-textconv', '-M', ...x], a.box)
  const files = d('--name-only', '-z', a.tree, now).split('\0').filter(Boolean)
  if (!files.length) return { files, code: false, text: '' }
  const source = files.filter(f => CODE.test(f) && !isTest(f)), tests = files.filter(f => isTest(f)), other = files.filter(f => !source.includes(f) && !tests.includes(f))
  const show = (fs: string[], max: number) => {
    if (!fs.length) return ''
    const whole = d('-W', a.tree, now, '--', ...fs)
    return whole.length <= max ? whole : cut(d('-U8', a.tree, now, '--', ...fs), max)
  }
  const bare = source.length ? d('-U0', a.tree, now, '--', ...source) : ''
  const facts: string[] = []
  const oldTests = tests.length ? d('--numstat', '--diff-filter=M', a.tree, now, '--', ...tests).split('\n').filter(l => Number(l.split('\t')[1]) > 0).map(l => l.split('\t')[2]) : []
  if (oldTests.length) facts.push(`Lines of tests that existed before were changed or removed in: ${oldTests.join(', ')}`)
  if (source.length && !tests.length) facts.push('No test was added or changed.')
  // The same line elsewhere: a fault that was copied is often repaired in one place only.
  const added = bare.split('\n').filter(l => /^\+(?!\+)/.test(l)).join('\n'), twins: string[] = []
  for (const l of new Set(bare.split('\n').filter(l => /^-(?!-)/.test(l)).map(l => l.slice(1).trim()))) {
    if (l.length < 18 || !/[(=.]/.test(l) || added.includes(l) || twins.length > 9) continue
    const hits = git(root, ['grep', '-nIF', '--untracked', '-e', l]).split('\n').filter(h => h && CODE.test(h.split(':')[0]!))
    if (hits.length && hits.length < 6) twins.push(...hits.map(h => cut(h, 200)))
  }
  const uses: string[] = []
  for (const n of names(bare)) {
    const hits = git(root, ['grep', '-nIwF', '--untracked', '-e', n]).split('\n').filter(h => { const f = h.split(':')[0]!; return h && CODE.test(f) && !isTest(f) })
    const far = hits.filter(h => !source.includes(h.split(':')[0]!)), pick = [...far, ...hits.filter(h => !far.includes(h))]
    if (pick.length) uses.push(`${n} (${hits.length} lines):`, ...pick.slice(0, 7).map(h => '  ' + cut(h, 180)))
  }
  const asked = a.requests.slice(-6).map((r, i, all) => `${i === all.length - 1 ? 'THE REQUEST TO JUDGE' : 'Earlier request'}:\n${cut(r, 6000)}`).join('\n\n')
  const part = (title: string, s: string) => s.trim() ? `<${title}>\n${s.trim()}\n</${title}>\n\n` : ''
  return {
    files, code: source.length > 0,
    text: part('requests', asked) + part('project_rules', rules(root, asked + added)) + part('change', show(source, 26000)) + part('tests_in_change', show(tests, 12000)) + part('other_files_in_change', show(other, 5000))
      + part('same_line_still_elsewhere', twins.join('\n')) + part('where_changed_names_are_used', cut(uses.join('\n'), 6000)) + part('facts', facts.join('\n'))
      + part('last_test_run', cut(a.test ?? 'none seen', 1500)) + part('authors_reply', cut(a.reply ?? '', 1500)),
  }
}

export const forget = (box: string) => { if (/thrifty-[\w]+$/.test(box)) rmSync(box, { recursive: true, force: true }) }
