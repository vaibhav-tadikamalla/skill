// Turns a prompt into a short answer: where the named things are, who uses them, or likely places for plain words.
import type { DefRow, Store } from './store.ts'
import { Linker, type Use } from './uses.ts'
import { ftsTerm, searchWords } from './words.ts'

export const BUDGET_CHARS = 5000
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

function useLines(linker: Linker, store: Store, d: DefRow, room: number): string[] {
  const u = linker.uses(d)
  const total = u.sure.length + u.unsure.length + u.text.length
  const lines = [...u.sure, ...u.unsure, ...u.text].reduce((n, x) => n + x.path.length + Math.min(x.text.length, 110) + 10, 0)
  // Shown whole when it fits, so nobody has to search again. Otherwise line numbers only.
  const whole = lines < room - 300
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
      const rows = whole ? [`    ${clean(path)}`, ...xs.map(x => `      ${x.line}: ${cut(x.text, 110)}`)] : [`    ${clean(path)}: ${xs.slice(0, 12).map(x => {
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

export function answer(store: Store, prompt: string): string {
  const paths = [...prompt.matchAll(/[\w@./-]+\.(?:tsx?|jsx?|mjs|cjs|py)\b/g)].map(m => m[0].replace(/^\.?\//, ''))
  const found: { name: string; defs: DefRow[] }[] = []
  for (const name of codeNames(prompt)) {
    const defs = resolve(store, name, paths)
    if (defs.length && !found.some(f => f.defs[0]!.id === defs[0]!.id)) found.push({ name, defs })
  }
  const lines: string[] = []
  const linker = found.length ? new Linker(store) : undefined
  const shown = found.slice(0, 4)
  let left = BUDGET_CHARS
  shown.forEach(({ defs }, i) => {
    const block: string[] = []
    for (const d of defs.slice(0, 4)) block.push(`- ${d.kind} ${clean(full(d))} at ${span(d)}: ${cut(d.sig, 140)}`)
    if (defs.length > 4) block.push(`  +${defs.length - 4} more definitions with this name`)
    if (defs.length <= 2) for (const d of defs)
      block.push(...useLines(linker!, store, d, (left - block.join('\n').length) / (shown.length - i) / defs.length))
    lines.push(...block)
    left -= block.join('\n').length
  })
  if (!found.length) lines.push(...likely(store, prompt))
  if (!lines.length) return ''
  return `Code map: a search of this project run just now, checked against the files on disk. Line numbers are current.\n${lines.join('\n')}`
}

/** Best definitions for a prompt that names no code. Silent unless several different words agree. */
export function likely(store: Store, prompt: string, limit = 10): string[] {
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
    .map(r => ({ ...r, score: r.score * (r.mass / all) * (TEST.test(r.path) ? (wantTests ? 0.7 : 0.4) : 1) }))
    .sort((a, b) => a.score - b.score)
  const files = new Map<string, DefRow[]>()
  let count = 0
  for (const d of ranked) {
    if (d.score > ranked[0]!.score * 0.4) break
    const list = files.get(d.path) ?? []
    if (list.length >= 3) continue
    files.set(d.path, [...list, d])
    if (++count >= limit) break
  }
  if (!count) return []
  return ['Best word matches for this request (may be wrong), by file:',
    ...[...files].map(([path, ds]) => `- ${clean(path)}: ${ds.sort((a, b) => a.line - b.line).map(d => `${cut(full(d), 60)} ${d.line}-${d.end}`).join(', ')}`)]
}
