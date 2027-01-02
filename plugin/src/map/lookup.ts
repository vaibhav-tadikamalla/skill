// Turns a prompt into a short answer: where the named things are, who uses them, or likely places for plain words.
import { Seen } from './session.ts'
import type { DefRow, Store } from './store.ts'
import { Linker, type Use } from './uses.ts'
import { ftsTerm, searchWords } from './words.ts'

// Claude Code cuts hook text at 10,000 characters.
export const BUDGET_CHARS = 8500
const BODY_LINES = 50, BODY_CHARS = 2600
const TEST = /(^|\/)(tests?|__tests__|__mocks__|spec|specs|e2e|fixtures|testing|benchmarks?|examples?)\/|(^|\/)(test_[^/]*|conftest)\.py$|[._-](test|spec)\.[^/]+$/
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

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
const cut = (s: string, n: number) => { const c = clean(s); return c.length > n ? c.slice(0, n - 1) + '…' : c }
const span = (d: DefRow) => `${clean(d.path)}:${d.line}${d.end > d.line ? `-${d.end}` : ''}`
// Tabs stay: Claude copies this text into edits.
const codeLine = (s: string) => { const c = s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' '); return c.length > 240 ? c.slice(0, 239) + '…' : c }
const full = (d: DefRow) => d.parent ? `${d.parent}.${d.name}` : d.name

function resolve(store: Store, name: string, paths: string[]): DefRow[] {
  const parts = name.split('.')
  let hits = store.named(parts.at(-1)!)
  if (parts.length > 1) hits = hits.filter(d => d.parent === parts.at(-2) || d.parent.endsWith('.' + parts.at(-2)))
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

const isImport = (t: string) => /^(import|from|export\s*[{*])\b|^export\s*[{*]|\brequire\(/.test(t)

function enclosing(store: Store, x: Use): DefRow | undefined {
  return store.inFile(x.path).filter(y => !FIELDS.has(y.kind) && y.kind !== 'variable' && y.line <= x.line && y.end >= x.line).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]
}

/** The code around a few use lines of one file, nearby ones joined. */
function around(linker: Linker, xs: Use[]): string[] {
  const out: string[] = []
  const lines = [...new Set(xs.map(x => x.line))].sort((a, b) => a - b)
  for (let i = 0; i < lines.length; i++) {
    const from = lines[i]! - 2
    while (i + 1 < lines.length && lines[i + 1]! - lines[i]! <= 6) i++
    out.push(...source(linker, xs[0]!.path, Math.max(1, from), lines[i]! + 3, 1500))
  }
  return out
}

function useLines(linker: Linker, store: Store, d: DefRow, room: number): string[] {
  const u = linker.uses(d)
  const total = u.sure.length + u.unsure.length + u.text.length
  const lines = [...u.sure, ...u.unsure, ...u.text].reduce((n, x) => n + x.path.length + Math.min(x.text.length, 110) + 10, 0)
  // Shown whole when it fits, so nobody has to search again. Otherwise line numbers only.
  const whole = lines < room - 300
  // A caller outside the tests is shown with the code around it, when there are few of them.
  const near = [...u.sure, ...u.unsure].filter(x => !TEST.test(x.path) && !isImport(x.text))
  const wide = whole && near.length <= 10 && lines + near.length * 260 < room - 300
  const out: string[] = []
  let dropped = false
  const show = (list: Use[], label: string) => {
    if (!list.length) return
    const files = new Map<string, Use[]>()
    for (const x of list) files.set(x.path, [...(files.get(x.path) ?? []), x])
    const sorted = [...files].sort((a, b) => Number(TEST.test(a[0])) - Number(TEST.test(b[0])) || a[0].localeCompare(b[0]))
    out.push(`  ${label}: ${list.length} line${list.length > 1 ? 's' : ''} in ${files.size} file${files.size > 1 ? 's' : ''}`)
    let i = 0
    for (; i < sorted.length; i++) {
      const [path, xs] = sorted[i]!
      const defs = whole ? [] : store.inFile(path).filter(x => !FIELDS.has(x.kind) && x.kind !== 'variable')
      const seen = new Set<string>()
      const some = wide ? xs.filter(x => near.includes(x)) : []
      const rows = whole ? [`    ${clean(path)}`, ...xs.filter(x => !some.includes(x)).map(x => `      ${x.line}: ${cut(x.text, 110)}`), ...(some.length ? around(linker, some) : [])] : [`    ${clean(path)}: ${xs.slice(0, 12).map(x => {
        const inside = defs.filter(y => y.line <= x.line && y.end >= x.line).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]
        const tag = inside ? full(inside).split('.').slice(-2).join('.').slice(0, 60) : ''
        if (!tag || seen.has(tag)) return String(x.line)
        seen.add(tag)
        return `${x.line} (${clean(tag)})`
      }).join(', ')}${xs.length > 12 ? `, +${xs.length - 12} more` : ''}`]
      if (!whole && xs.length > 12) dropped = true
      if ([...out, ...rows].join('\n').length > room) { dropped = true; break }
      out.push(...rows)
    }
    if (i < sorted.length) out.push(`    +${sorted.length - i} more files not listed`)
  }
  show(u.sure, 'used by')
  show(u.unsure, 'not sure (same name, link unproven)')
  show(u.text, 'in comments or strings')
  if (u.docs.length) out.push(`  in other files: ${[...new Set(u.docs.map(x => `${clean(x.path)}:${x.line}`))].slice(0, 8).join(', ')}${u.docs.length > 8 ? `, +${u.docs.length - 8} more` : ''}`)
  if (u.other) out.push(`  left out: ${u.other} lines where the name means a different definition`)
  if (u.cut) out.push('  very common name: the list is incomplete')
  else if (!total && !u.docs.length) out.push('  no uses found by name; calls built at run time are not visible here')
  else if (!dropped && u.docs.length <= 8) out.push(`  This covers every line in the project that contains "${clean(d.name)}", as a whole-word grep would.`)
  return out
}

/** One definition in the answer. `code` and `uses` may already be in the chat; `now` is its full current text. */
interface Block { key: string; label: string; head: string; code: string[]; now: string[]; uses: string[] }
const lineCount = (b: Block) => [b.head, ...b.code, ...b.uses].join('\n').length
const block = (d: DefRow, head: string): Block => ({ key: `${d.path}#${full(d)}`, label: `${cut(full(d), 60)} (${span(d)})`, head, code: [], now: [], uses: [] })
const current = (linker: Linker, d: DefRow) => { try { return linker.read(d.path).split('\n').slice(d.line - 1, d.end).map(codeLine) } catch { return [] } }

/** The blocks as text, without what this chat already holds. In a new chat nothing is left out. */
function render(blocks: Block[], seen: Seen): string[] {
  const out: string[] = [], same: string[] = []
  let fresh = false
  for (const b of blocks) {
    const before = seen.has(b.key)
    const code = b.code.length ? seen.code(b.key, b.code, b.now) : { rows: [], before: false }
    const uses = b.uses.length ? seen.list(b.key, [b.uses]).flat() : []
    const first = seen.once(b.key)
    if (before ? !code.rows.length && !uses.length : !first) { same.push(b.label); continue }
    fresh = true
    out.push(b.head, ...(code.before && code.rows.length ? ['  only the lines not shown above yet:'] : []), ...code.rows, ...uses)
  }
  // Nothing new: say nothing at all.
  if (!fresh) return []
  if (same.length) out.push(`Shown above, unchanged: ${same.join(', ')}`)
  return out
}

export function answer(store: Store, prompt: string, seen = new Seen()): string {
  const paths = [...prompt.matchAll(/[\w@./-]+\.(?:tsx?|jsx?|mjs|cjs|py)\b/g)].map(m => m[0].replace(/^\.?\//, ''))
  const found: { name: string; defs: DefRow[] }[] = []
  for (const name of codeNames(prompt)) {
    const defs = resolve(store, name, paths)
    if (defs.length && !found.some(f => f.defs[0]!.id === defs[0]!.id)) found.push({ name, defs })
  }
  const linker = new Linker(store)
  const blocks: Block[] = []
  const shown = found.slice(0, 4)
  let left = BUDGET_CHARS
  const size = (bs: Block[]) => bs.reduce((n, b) => n + lineCount(b) + 1, -1)
  shown.forEach(({ defs }, i) => {
    const mine: Block[] = []
    // Every name and every definition gets an equal share of what is left.
    const share = left / (shown.length - i)
    defs.slice(0, 4).forEach((d, k) => {
      // Code comes straight after its own heading, so it can not be taken for another file's.
      const b = block(d, `- ${d.kind} ${clean(full(d))} at ${span(d)}: ${cut(d.sig, 140)}`)
      mine.push(b)
      if (defs.length > 2) return
      const room = () => (share - size(mine)) / (defs.length - k)
      if (d.end > d.line) { b.code = source(linker, d.path, d.line, d.end, Math.min(BODY_CHARS, room() / 2)); b.now = current(linker, d) }
      b.uses = useLines(linker, store, d, room())
    })
    if (defs.length > 4) mine.at(-1)!.uses.push(`  +${defs.length - 4} more definitions with this name`)
    blocks.push(...mine)
    left -= size(mine)
  })
  const lines = found.length ? render(blocks, seen) : render(likely(store, prompt, linker), seen)
  if (!lines.length) return ''
  if (!found.length) lines.unshift('Best word matches for this request (may be wrong), best first:')
  return `Code map: a search of this project run just now, checked against the files on disk. Line numbers and code are the current file contents.\n${lines.join('\n')}`
}

/** Best definitions for a prompt that names no code. Silent unless several different words agree. */
export function likely(store: Store, prompt: string, linker: Linker, limit = 10): Block[] {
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
    .map(r => ({ ...r, score: r.score * (r.mass / all) * (TEST.test(r.path) ? (wantTests ? 0.7 : 0.4) : 1) * (/^(type|interface)$/.test(r.kind) ? 0.5 : 1) }))
    .sort((a, b) => a.score - b.score)
  const picked: DefRow[] = []
  for (const d of ranked) {
    if (d.score > ranked[0]!.score * 0.4 || picked.length >= limit) break
    const near = picked.filter(x => x.path === d.path)
    // A class and its own method would show the same code twice.
    if (near.length < 3 && !near.some(x => (x.line <= d.line && x.end >= d.end) || (d.line <= x.line && d.end >= x.end))) picked.push(d)
  }
  if (!picked.length) return []
  const out: Block[] = []
  let left = BUDGET_CHARS - 400
  picked.forEach((d, i) => {
    const b = block(d, `- ${d.kind} ${cut(full(d), 80)} at ${span(d)}`), mine = [b]
    // The best few come with their code and the places that use them; the rest are only named.
    if (i < 5) { b.code = source(linker, d.path, d.line, d.end, 1800); b.now = current(linker, d) }
    if (i < 3) {
      const u = linker.uses(d)
      const near = u.sure.filter(x => !TEST.test(x.path) && !isImport(x.text) && !(x.path === d.path && x.line >= d.line && x.line <= d.end))
      if (near.length && !u.cut) b.uses.push('  used at:', ...near.slice(0, 6).map(x => { const f = enclosing(store, x); return `    ${clean(x.path)}:${x.line}${f ? ` (in ${cut(full(f), 60)})` : ''}: ${cut(x.text, 110)}` }), ...(near.length > 6 ? [`    +${near.length - 6} more`] : []))
      // Used in one or two places only: what happens there is probably part of the answer.
      if (near.length <= 2 && !u.cut) for (const f of new Map(near.map(x => enclosing(store, x)).filter(f => f && f.id !== d.id && !picked.includes(f)).map(f => [f!.id, f!])).values())
        if (f.end - f.line < BODY_LINES * 2) mine.push({ ...block(f, `  code of ${cut(full(f), 80)} at ${span(f)}`), code: source(linker, f.path, f.line, f.end, 2200), now: current(linker, f) })
    }
    const size = (bs: Block[]) => bs.reduce((n, x) => n + lineCount(x) + 1, 0)
    if (size(mine) > left) { mine.length = 1; b.code = []; b.now = []; b.uses = []; if (size(mine) > left) return }
    out.push(...mine)
    left -= size(mine)
  })
  return out
}
