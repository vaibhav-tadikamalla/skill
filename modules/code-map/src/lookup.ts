// Turns a prompt into a short answer: where the named things are, who uses them, or likely places for plain words.
import type { DefRow, Store } from './store.ts'
import { Linker, type Use } from './uses.ts'
import { searchWords } from './words.ts'

export const BUDGET_CHARS = 3200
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
  const group = (list: Use[]) => {
    const files = new Map<string, Use[]>()
    for (const x of list) files.set(x.path, [...(files.get(x.path) ?? []), x])
    return [...files].sort((a, b) => Number(TEST.test(a[0])) - Number(TEST.test(b[0])) || a[0].localeCompare(b[0]))
  }
  const out: string[] = []
  const show = (list: Use[], label: string) => {
    if (!list.length) return
    const files = group(list)
    const brief = list.filter(x => !TEST.test(x.path)).length <= 12
    out.push(`  ${label}: ${list.length} line${list.length > 1 ? 's' : ''} in ${files.length} file${files.length > 1 ? 's' : ''}`)
    let i = 0
    for (; i < files.length; i++) {
      const [path, xs] = files[i]!
      const defs = store.inFile(path).filter(x => !FIELDS.has(x.kind) && x.kind !== 'variable')
      const seen = new Set<string>()
      if (brief && !TEST.test(path)) {
        // Few enough uses to show the lines themselves, so nobody has to search again to see them.
        const rows = xs.map(x => `    ${clean(path)}:${x.line}: ${cut(x.text, 120)}`)
        if ([...out, ...rows].join('\n').length > room) break
        out.push(...rows)
        continue
      }
      const at = xs.slice(0, 12).map(x => {
        const inside = defs.filter(y => y.line <= x.line && y.end >= x.line).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]
        const tag = inside ? full(inside).split('.').slice(-2).join('.').slice(0, 60) : ''
        if (!tag || seen.has(tag)) return String(x.line)
        seen.add(tag)
        return `${x.line} (${clean(tag)})`
      })
      const row = `    ${clean(path)}: ${at.join(', ')}${xs.length > 12 ? `, +${xs.length - 12} more` : ''}`
      if (out.join('\n').length + row.length > room) break
      out.push(row)
    }
    if (i < files.length) out.push(`    +${files.length - i} more files not listed`)
  }
  show(u.sure, 'used by')
  show(u.unsure, 'not sure (same name, link unproven)')
  if (u.other) out.push(`  left out: ${u.other} lines where the name means something else`)
  if (u.cut) out.push('  very common name: the list is incomplete')
  if (!u.sure.length && !u.unsure.length) out.push('  no uses found by name; calls built at run time are not visible here')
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
    .map(w => ({ w, n: store.frequency(w) }))
    .filter(t => t.n > 0 && t.n < total * 0.15)
    .sort((a, b) => a.n - b.n).slice(0, 14)
  if (terms.length < 2) return []
  const wantTests = /\btests?\b/i.test(prompt)
  const rows = store.search(terms.map(t => `"${t.w}"`).join(' OR '), 60)
    .filter(d => !FIELDS.has(d.kind))
    .map(d => ({ ...d, score: d.score * (TEST.test(d.path) && !wantTests ? 0.4 : TEST.test(d.path) ? 0.7 : 1) }))
    .sort((a, b) => a.score - b.score)
  const files = new Map<string, DefRow[]>()
  let count = 0
  for (const d of rows) {
    if (d.score > rows[0]!.score * 0.45) break
    const list = files.get(d.path) ?? []
    if (list.length >= 3) continue
    files.set(d.path, [...list, d])
    if (++count >= limit) break
  }
  if (!count) return []
  return ['Best word matches for this request (may be wrong), by file:',
    ...[...files].map(([path, ds]) => `- ${clean(path)}: ${ds.sort((a, b) => a.line - b.line).map(d => `${cut(full(d), 60)} ${d.line}-${d.end}`).join(', ')}`)]
}
