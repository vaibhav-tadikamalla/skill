// Turns a prompt into a short answer: where the named things are, who uses them, or likely places for plain words.
import { Seen } from './session.ts'
import type { DefRow, Store } from './store.ts'
import { Linker, type Use } from './uses.ts'
import { ftsTerm, searchWords } from './words.ts'

// Claude Code cuts hook text at 10,000 characters.
// Much less than that is enough: see docs/ITERATIONS.md, final round.
export const BUDGET_CHARS = 5000
const BODY_LINES = 40, BODY_CHARS = 1800
export const TEST = /(^|\/)(tests?|__tests__|__mocks__|spec|specs|e2e|fixtures|testing|benchmarks?|examples?)\/|(^|\/)(test_[^/]*|conftest)\.py$|[._-](test|spec)\.[^/]+$/
const FIELDS = new Set(['field', 'attribute'])

/** Prompt text shaped like code: `quoted`, camelCase, snake_case, a.b, name(). Returns names, best first. */
export function codeNames(prompt: string): string[] {
  const out: string[] = []
  const add = (s: string) => { if (/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(s) && s.length > 1 && s.length < 80 && !out.includes(s)) out.push(s) }
  for (const m of prompt.matchAll(/`([^`\n]{2,80})`/g)) add(m[1]!.trim().replace(/\(.*\)$/, ''))
  for (const m of prompt.matchAll(/(?<![\w$/.-])[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:\(\))?/g)) {
    const t = m[0], b = t.replace(/\(\)$/, '')
    if (t !== b || /[a-z][A-Z]|[a-zA-Z0-9]_[a-zA-Z0-9]|^_\w/.test(b)) add(b)
  }
  return out.slice(0, 12)
}

export const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
const cut = (s: string, n: number) => { const c = clean(s); return c.length > n ? c.slice(0, n - 1) + '…' : c }
const span = (d: DefRow) => `${clean(d.path)}:${d.line}${d.end > d.line ? `-${d.end}` : ''}`
// Tabs stay: Claude copies this text into edits.
const codeLine = (s: string) => { const c = s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' '); return c.length > 240 ? c.slice(0, 239) + '…' : c }
export const full = (d: DefRow) => d.parent ? `${d.parent}.${d.name}` : d.name

function resolve(store: Store, name: string, paths: string[]): DefRow[] {
  const parts = name.split('.')
  let hits = store.named(parts.at(-1)!)
  if (parts.length > 1) {
    const owner = parts.at(-2)!
    const inside = hits.filter(d => d.parent === owner || d.parent.endsWith('.' + owner))
    // `module.name`: the owner is the file or its folder.
    hits = inside.length ? inside : hits.filter(d => !d.parent && new RegExp(`(^|/)${owner.replace(/\$/g, '\\$')}(/(__init__|index))?\\.\\w+$`).test(d.path))
  }
  const real = hits.filter(d => !FIELDS.has(d.kind))
  if (real.length) hits = real
  const top = hits.filter(d => !d.parent)
  if (parts.length === 1 && top.length) hits = top
  const inPath = hits.filter(d => paths.some(p => d.path.endsWith(p)))
  if (inPath.length) return inPath
  const main = hits.filter(d => !TEST.test(d.path))
  return main.length ? main : hits
}

/** Numbered source lines, read from disk now. Cut at `room` characters. */
function source(linker: Linker, path: string, from: number, to: number, room = BODY_CHARS): string[] {
  let text: string[]
  try { text = linker.read(path).split('\n') } catch { return [] }
  const out: string[] = []
  const last = Math.min(to, from + BODY_LINES - 1, text.length)
  for (let n = Math.max(1, from); n <= last; n++) {
    const row = `${n}\t${codeLine(text[n - 1]!)}`
    if ((room -= row.length + 1) < 0) break
    out.push(row)
  }
  const shown = from + out.length - 1
  if (out.length && shown < Math.min(to, text.length)) out.push(`(cut: goes on to line ${to})`)
  return out
}

/** One definition in the answer: a heading, then code and a list of uses that may already have been shown in this chat. */
interface Block { head: string; key: string; label: string; notes: string[]; code: string[]; now: string[]; uses: string[][]; foot: string[] }
const block = (d: DefRow, head: string): Block => ({ head, key: `${d.path}#${full(d)}`, label: `${cut(full(d), 60)} (${span(d)})`, notes: [], code: [], now: [], uses: [], foot: [] })
const text = (b: Block) => [b.head, ...b.notes, ...b.code, ...b.uses.flat(), ...b.foot].join('\n')
const now = (linker: Linker, d: DefRow) => { try { return linker.read(d.path).split('\n').slice(d.line - 1, d.end).map(codeLine) } catch { return [] } }

/** The blocks as text, without what this chat already holds. */
function render(blocks: Block[], seen: Seen): string[] {
  const out: string[] = [], same: string[] = []
  for (const b of blocks) {
    const before = seen.has(b.key)
    const code = b.code.length ? seen.code(b.key, b.code, b.now) : { rows: [], before: false }
    const uses = b.uses.length ? seen.list(b.key, b.uses) : []
    if (before && !code.rows.length && !uses.length) { same.push(b.label); continue }
    if (!b.code.length && !b.uses.length && !seen.once(b.key)) { same.push(b.label); continue }
    out.push(b.head)
    if (!before) { out.push(...b.notes, ...code.rows, ...b.uses.flat(), ...b.foot); continue }
    if (code.before && code.rows.length) out.push('  only the lines not shown above yet:', ...code.rows)
    else out.push(...code.rows)
    if (uses.length) out.push(...(uses.length < b.uses.length ? ['  uses, only what is new since the list above:'] : []), ...uses.flat())
  }
  // Nothing new: say nothing at all.
  if (out.length && same.length) out.push(`Shown above, unchanged: ${same.join(', ')}`)
  return out
}

export const isImport = (t: string) => /^(import|from|export\s*[{*])\b|^export\s*[{*]|\brequire\(/.test(t)

function enclosing(store: Store, x: Use): DefRow | undefined {
  return store.inFile(x.path).filter(y => !FIELDS.has(y.kind) && y.kind !== 'variable' && y.line <= x.line && y.end >= x.line).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]
}

/** The code around a few use lines of one file, nearby ones joined. */
function around(linker: Linker, xs: Use[]): string[] {
  const out: string[] = []
  const lines = [...new Set(xs.map(x => x.line))].sort((a, b) => a - b)
  for (let i = 0; i < lines.length; i++) {
    const from = lines[i]! - 1
    while (i + 1 < lines.length && lines[i + 1]! - lines[i]! <= 6) i++
    out.push(...source(linker, xs[0]!.path, Math.max(1, from), lines[i]! + 2, 1000))
  }
  return out
}

function useLines(linker: Linker, store: Store, d: DefRow, room: number): { uses: string[][]; foot: string[] } {
  const u = linker.uses(d)
  const total = u.sure.length + u.unsure.length + u.text.length
  // Tests and imports are named by line number only: their text was rarely needed.
  const brief = (x: Use) => TEST.test(x.path) || isImport(x.text)
  const lines = [...u.sure, ...u.unsure, ...u.text].reduce((n, x) => n + (brief(x) ? 6 : x.path.length + Math.min(x.text.length, 110) + 10), 0)
  // Shown whole when it fits, so nobody has to search again. Otherwise line numbers only.
  const whole = lines < room - 300
  // A caller outside the tests is shown with the code around it, when there are few of them.
  const near = [...u.sure, ...u.unsure].filter(x => !TEST.test(x.path) && !isImport(x.text))
  const wide = whole && near.length <= 6 && lines + near.length * 200 < room - 300
  const out: string[][] = [], foot: string[] = []
  let dropped = false
  const show = (list: Use[], label: string, max = Infinity) => {
    if (!list.length) return
    const files = new Map<string, Use[]>()
    for (const x of list) files.set(x.path, [...(files.get(x.path) ?? []), x])
    // A list that can not be complete names no tests or migrations: the reader has to search for those anyway.
    const side = (p: string) => TEST.test(p) || /(^|\/)migrations\//.test(p)
    const all = files.size, tests = all > max ? [...files.keys()].filter(side) : []
    for (const p of tests) files.delete(p)
    const sorted = [...files].sort((a, b) => Number(TEST.test(a[0])) - Number(TEST.test(b[0])) || a[0].localeCompare(b[0]))
    out.push([`  ${label}: ${list.length} line${list.length > 1 ? 's' : ''} in ${all} file${all > 1 ? 's' : ''}`])
    let i = 0
    for (; i < Math.min(sorted.length, max); i++) {
      const [path, xs] = sorted[i]!
      const defs = whole ? [] : store.inFile(path).filter(x => !FIELDS.has(x.kind) && x.kind !== 'variable')
      const seen = new Set<string>()
      const some = wide ? xs.filter(x => near.includes(x)) : []
      const numbers = xs.filter(brief).map(x => x.line)
      const rows = whole ? [`    ${clean(path)}${numbers.length ? `: ${numbers.slice(0, 30).join(', ')}${numbers.length > 30 ? `, +${numbers.length - 30} more` : ''}` : ''}`,
        ...xs.filter(x => !brief(x) && !some.includes(x)).map(x => `      ${x.line}: ${cut(x.text, 110)}`), ...(some.length ? around(linker, some) : [])] : [`    ${clean(path)}: ${xs.slice(0, 12).map(x => {
        const inside = defs.filter(y => y.line <= x.line && y.end >= x.line).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]
        const tag = inside ? full(inside).split('.').slice(-2).join('.').slice(0, 60) : ''
        if (!tag || seen.has(tag)) return String(x.line)
        seen.add(tag)
        return `${x.line} (${clean(tag)})`
      }).join(', ')}${xs.length > 12 ? `, +${xs.length - 12} more` : ''}`]
      if (!whole && xs.length > 12) dropped = true
      if ([...out.flat(), ...rows].join('\n').length > room) { dropped = true; break }
      out.push(rows)
    }
    const rest = sorted.length - i
    if (rest || tests.length) { dropped = true; out.push([`    not listed: ${[rest && `${rest} more file${rest > 1 ? 's' : ''}`, tests.length && `${tests.length} test or migration file${tests.length > 1 ? 's' : ''}`].filter(Boolean).join(', ')}`]) }
  }
  show(u.sure, 'used by', whole ? Infinity : 14)
  show(u.unsure, 'not sure (same name, link unproven)', whole ? Infinity : 6)
  show(u.text, 'in comments or strings', whole ? Infinity : 0)
  if (u.docs.length) foot.push(`  in other files: ${[...new Set(u.docs.map(x => `${clean(x.path)}:${x.line}`))].slice(0, 8).join(', ')}${u.docs.length > 8 ? `, +${u.docs.length - 8} more` : ''}`)
  if (u.other) foot.push(`  left out: ${u.other} lines where the name means a different definition`)
  if (u.cut) foot.push('  very common name: the list is incomplete')
  else if (!total && !u.docs.length) foot.push('  no uses found by name; calls built at run time are not visible here')
  else if (!dropped && u.docs.length <= 8) foot.push(`  Complete: a whole-word grep for "${clean(d.name)}" finds nothing more.`)
  return { uses: out, foot }
}

export function answer(store: Store, prompt: string, seen = new Seen()): string {
  const paths = [...prompt.matchAll(/[\w@./-]+\.(?:tsx?|jsx?|mjs|cjs|py)\b/g)].map(m => m[0].replace(/^\.?\//, ''))
  const found: { name: string; defs: DefRow[] }[] = []
  for (const name of codeNames(prompt)) {
    const defs = resolve(store, name, paths)
    if (defs.length && !found.some(f => f.defs[0]!.id === defs[0]!.id)) found.push({ name, defs })
  }
  const linker = new Linker(store)
  if (!found.length) return finish(likely(store, prompt, linker), seen, 'Best word matches for this request (may be wrong), best first:')
  return finish(describe(store, linker, found.map(f => f.defs).slice(0, 4)), seen)
}

const finish = (blocks: Block[], seen: Seen, title = '') => {
  const lines = render(blocks, seen)
  return lines.length ? ['Code map: a live search of this project. Code and line numbers are what the files hold now.', ...(title ? [title] : []), ...lines].join('\n') : ''
}

/** Code and uses of some definitions. `names` holds the definitions of each name. */
function describe(store: Store, linker: Linker, names: DefRow[][], withCode = true): Block[] {
  const out: Block[] = []
  let left = BUDGET_CHARS
  names.forEach((defs, i) => {
    // Every name and every definition gets an equal share of what is left.
    const share = left / (names.length - i)
    const mine: Block[] = []
    defs.slice(0, 4).forEach((d, k) => {
      // Code comes straight after its own heading, so it can not be taken for another file's.
      const b = block(d, `- ${d.kind} ${clean(full(d))} at ${span(d)}: ${cut(d.sig, 140)}`)
      mine.push(b)
      if (defs.length > 2) return
      const room = () => (share - mine.map(text).join('\n').length) / (defs.length - k)
      if (withCode && d.end > d.line) { b.code = source(linker, d.path, d.line, d.end, Math.min(BODY_CHARS, room() / 2)); b.now = now(linker, d) }
      Object.assign(b, useLines(linker, store, d, room()))
    })
    if (defs.length > 4) mine.at(-1)!.foot.push(`  +${defs.length - 4} more definitions with this name`)
    out.push(...mine)
    left -= mine.map(text).join('\n').length
  })
  return out
}

/** Who uses these names: what `uses NAME` prints. */
export function usesOf(store: Store, names: string[], paths: string[] = []): string {
  const defs = names.map(n => resolve(store, n, paths)).filter(d => d.length).slice(0, 4)
  return finish(describe(store, new Linker(store), defs, false), new Seen())
}

/** Other definitions with the same name outside the tests: often copies that need the same change. */
function sameName(store: Store, d: DefRow): string {
  if (d.end - d.line < 3 || !/function|method|class/.test(d.kind)) return ''
  const near = (p: string) => { let i = 0; while (p[i] === d.path[i] && i < p.length) i++; return i }
  const others = store.named(d.name).filter(x => x.id !== d.id && x.end - x.line >= 3 && !TEST.test(x.path) && x.kind === d.kind).sort((a, b) => near(b.path) - near(a.path))
  return others.length && others.length <= 20 ? `  same name: ${others.slice(0, 6).map(x => `${clean(x.path)}:${x.line}`).join(', ')}${others.length > 6 ? `, +${others.length - 6} more` : ''}` : ''
}

/** First line of the part of a long definition that holds the most of the searched words. */
function densest(linker: Linker, d: DefRow, queries: string[], size: number): number {
  let text: string[]
  try { text = linker.read(d.path).split('\n').slice(d.line - 1, d.end) } catch { return d.line }
  const stems = queries.map(q => q.replace(/["*]/g, ''))
  const marks = text.map(l => { const t = l.toLowerCase(); return stems.filter(s => t.includes(s)).length })
  let best = 0, at = 0
  for (let i = 0; i + size <= marks.length; i += 4) { const n = marks.slice(i, i + size).reduce((a, b) => a + b, 0); if (n > best) { best = n; at = i } }
  return d.line + at
}

/** Proven uses of a definition, without tests, imports and itself. */
function outside(linker: Linker, d: DefRow): Use[] {
  const u = linker.uses(d)
  return u.cut ? [] : u.sure.filter(x => !TEST.test(x.path) && !isImport(x.text) && !(x.path === d.path && x.line >= d.line && x.line <= d.end))
}
const usedAt = (store: Store, near: Use[]) => near.length ? ['  used at:', ...near.slice(0, 4).map(x => { const f = enclosing(store, x); return `    ${clean(x.path)}:${x.line}${f ? ` (in ${cut(full(f), 60)})` : ''}` }), ...(near.length > 4 ? [`    +${near.length - 4} more`] : [])] : []

/** Best definitions for a prompt that names no code. Silent unless several different words agree. */
export function likely(store: Store, prompt: string, linker: Linker, limit = 5): Block[] {
  const total = Math.max(1, store.size())
  const terms = searchWords(prompt).slice(0, 60)
    .map(w => { const q = ftsTerm(w); return { q, n: store.frequency(q) } })
    .filter(t => t.n > 0 && t.n < total * 0.15)
    .sort((a, b) => a.n - b.n).slice(0, 14)
  if (terms.length < 2) return []
  const wantTests = /\btests?\b/i.test(prompt)
  const rows = store.search(terms.map(t => t.q).join(' OR '), 80).map(d => ({ ...d, score: d.score, hits: 0, mass: 0 }))
  // A rare word counts for more than a common one. One matching word is not evidence.
  const byId = new Map(rows.map(r => [r.id, r]))
  let all = 0
  for (const t of terms) {
    const weight = Math.log(total / t.n)
    all += weight
    for (const id of store.having(t.q, [...byId.keys()])) { const r = byId.get(id)!; r.hits++; r.mass += weight }
  }
  const best = Math.max(0, ...rows.filter(r => r.hits >= 2).map(r => r.mass))
  const ranked = rows.filter(r => r.hits >= 2 && (!FIELDS.has(r.kind) || r.end > r.line) && r.mass >= Math.max(best * 0.6, all * 0.2))
    .map(r => ({ ...r, score: r.score * (r.mass / all) * (TEST.test(r.path) ? (wantTests ? 0.7 : 0.4) : 1) * (/^(type|interface|attribute|field|variable)$/.test(r.kind) ? 0.5 : 1) * (/(^|\/)migrations\//.test(r.path) ? 0.4 : 1) }))
    .sort((a, b) => a.score - b.score)
  const picked: DefRow[] = []
  for (const d of ranked) {
    if (d.score > ranked[0]!.score * 0.4 || picked.length >= limit) break
    const near = picked.filter(x => x.path === d.path)
    // A class and its own method would show the same code twice.
    if (near.length < 3 && !picked.some(x => x.name === d.name && x.kind === d.kind) && !near.some(x => (x.line <= d.line && x.end >= d.end) || (d.line <= x.line && d.end >= x.end))) picked.push(d)
  }
  if (!picked.length) return []
  const out: Block[] = []
  let left = BUDGET_CHARS - 300
  const add = (b: Block) => { const n = text(b).length + 1; if (n > left) return false; out.push(b); left -= n; return true }
  picked.forEach((d, i) => {
    const b = block(d, `- ${d.kind} ${cut(full(d), 80)} at ${span(d)}`)
    const short = { ...b }
    const twins = sameName(store, d)
    if (twins) b.notes.push(twins)
    // The best few come with their code and the places that use them; the rest are only named.
    if (i >= 3) return void (add(b) || add(short))
    const from = d.end - d.line < 30 ? d.line : densest(linker, d, terms.map(t => t.q), 24)
    b.code = source(linker, d.path, from, Math.min(d.end, from === d.line ? d.end : from + 23), i ? 1000 : 1500)
    b.now = now(linker, d)
    const near = outside(linker, d)
    b.foot.push(...usedAt(store, near))
    if (!add(b)) return void add(short)
    // Used in one or two places only: what happens there is probably part of the answer.
    if (i < 2 && near.length <= 2) for (const x of near) {
      const f = enclosing(store, x)
      if (!f || f.id === d.id || picked.slice(0, 3).some(p => p.id === f.id) || out.some(o => o.key === `${f.path}#${full(f)}`)) continue
      const c = block(f, `- its user ${cut(full(f), 80)} at ${span(f)}`)
      const from = f.end - f.line < 24 ? f.line : Math.max(f.line, x.line - 8)
      c.code = source(linker, f.path, from, Math.min(f.end, from + 23), 1100)
      c.now = now(linker, f)
      c.foot.push(...usedAt(store, outside(linker, f)))
      add(c)
    }
  })
  return out
}
