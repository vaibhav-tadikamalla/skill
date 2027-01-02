// After an edit: where else is the same code, and who else calls what was changed? Said in a few lines, once per place.
import { realpathSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { clean, full, isImport, TEST } from './lookup.ts'
import type { Seen } from './session.ts'
import { langOf } from './extract.ts'
import { git, type DefRow, type Store } from './store.ts'
import { Linker } from './uses.ts'

export interface Edit { file_path?: string; old_string?: string; new_string?: string }

const AROUND = 5, WINDOW = 14, MAX_PLACES = 6
// Lines that say something: not brackets, comments, imports or very short ones.
const telling = (l: string) => { const t = l.trim(); return t.length >= 6 && /[A-Za-z]{3}/.test(t) && !/^(\/\/|#|\*|\/\*|"""|@)/.test(t) && !isImport(t) && !/^(return|else|try|finally|pass|break|continue)\b.{0,8}$/.test(t) }
const enclosing = (store: Store, path: string, line: number): DefRow | undefined =>
  store.inFile(path).filter(d => d.line <= line && d.end >= line && /function|method|class/.test(d.kind)).sort((a, b) => (a.end - a.line) - (b.end - b.line))[0]

const edited = (path: string, d?: DefRow) => `edited ${path} ${d ? full(d) : ''}`

export function afterEdit(store: Store, edit: Edit, seen: Seen): string {
  const { file_path: file, old_string: before = '', new_string: after = '' } = edit
  if (!file || !langOf(file) || before.length > 20000 || after.length > 20000) return ''
  let path: string
  try { path = relative(store.root, realpathSync(isAbsolute(file) ? file : join(store.root, file))) } catch { return '' }
  if (path.startsWith('..') || TEST.test(path) || !store.files.includes(path)) return ''
  const linker = new Linker(store)
  const now = linker.read(path), at = now.indexOf(after)
  if (at < 0) return ''
  const first = now.slice(0, at).split('\n').length, last = first + after.split('\n').length - 1
  const lines = now.split('\n')
  seen.once(edited(path, enclosing(store, path, first)))
  const out = [...copies(store, linker, path, lines, before, after, first, last, seen), ...callers(store, linker, path, before, after, first, last, seen)]
  return out.length ? `Code map, after this edit:\n${out.join('\n')}` : ''
}

/** Places that still look like the code before the edit. */
function copies(store: Store, linker: Linker, path: string, lines: string[], before: string, after: string, first: number, last: number, seen: Seen): string[] {
  // The code as it was, with a few lines around it: a fix that only adds lines is still recognised.
  const marks = new Map<string, number>()
  const mark = (l: string, weight: number) => { const t = l.trim(); if (telling(t) && (marks.get(t) ?? 0) < weight) marks.set(t, weight) }
  const inner = before.split('\n')
  inner.forEach(l => mark(l, 1))
  // Lines further from the edit say less.
  for (let k = 1; k <= AROUND; k++) { mark(lines[first - 1 - k] ?? '', 1.1 - k * 0.2); mark(lines[last - 1 + k] ?? '', 1.1 - k * 0.2) }
  if (marks.size < 2) return []
  const top = [...marks].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 12)
  const added = [...new Set(after.split('\n').map(l => l.trim()).filter(l => telling(l) && !before.includes(l)))]
  const raw = git(store.root, ['grep', '-zInF', '--untracked', '--no-color', ...top.flatMap(([m]) => ['-e', m]), '--', ...new Set([`*.${path.split('.').at(-1)}`, ...(/\.[cm]?[jt]sx?$/.test(path) ? ['*.ts', '*.tsx', '*.js', '*.jsx'] : [])])], [0, 1])
  const wanted = new Map(top), often = new Map<string, number>(), files = new Map<string, { line: number; mark: string }[]>()
  let n = 0
  for (const row of raw.split('\n')) {
    const [p, line, text] = row.split('\0')
    if (!p || !line || text === undefined) continue
    if (++n > 8000) return []
    const mark = text.trim(), nr = Number(line)
    if (!wanted.has(mark) || TEST.test(p) || (p === path && nr >= first - AROUND && nr <= last + AROUND)) continue
    often.set(mark, (often.get(mark) ?? 0) + 1)
    files.set(p, [...(files.get(p) ?? []), { line: nr, mark }])
  }
  // A line found in few places is strong evidence, a line found everywhere is none.
  const value = (m: string) => wanted.get(m)! * Math.max(0, 1 - Math.log2(often.get(m) ?? 1) / 7)
  const all = top.reduce((sum, [m]) => sum + value(m), 0)
  const found: { p: string; line: number; score: number }[] = []
  for (const [p, hits] of files) for (let i = 0; i < hits.length; i++) {
    const near = hits.slice(i).filter(h => h.line - hits[i]!.line <= WINDOW + inner.length)
    const own = [...new Set(near.map(h => h.mark))]
    const score = own.reduce((sum, m) => sum + value(m), 0) / all
    if (score < 0.3 || own.length < 2 || !own.some(m => often.get(m)! <= 12)) continue
    const there = linker.read(p).split('\n').slice(Math.max(0, hits[i]!.line - 1 - AROUND), near.at(-1)!.line + AROUND + after.split('\n').length).map(l => l.trim())
    // Already changed in the same way.
    if (!(added.length && added.every(l => there.includes(l)))) found.push({ p, line: near.find(h => wanted.get(h.mark)! >= 0.9)?.line ?? hits[i]!.line, score })
    i += near.length - 1
  }
  // Places this chat has edited itself are known.
  const fresh = found.filter(f => !seen.said(edited(f.p, enclosing(store, f.p, f.line)))).sort((a, b) => b.score - a.score).filter(f => { const d = enclosing(store, f.p, f.line); return seen.once(`copy ${f.p} ${d ? full(d) : ''} ${top[0]![0]}`) })
  if (!fresh.length) return []
  return ['- similar code without this change, maybe with the same problem:', ...fresh.slice(0, MAX_PLACES).map(f => { const d = enclosing(store, f.p, f.line); return `    ${clean(f.p)}:${f.line}${d ? ` (${clean(full(d))})` : ''}` }), ...(fresh.length > MAX_PLACES ? [`    +${fresh.length - MAX_PLACES} more`] : [])]
}

/** The calls in a piece of code: name and arguments, without spaces. Calls that do not end inside the piece count as they are. */
function calls(s: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of s.slice(0, 5000).matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) {
    let depth = 1, i = m.index + m[0].length
    const from = i
    for (; i < s.length && depth; i++) depth += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0
    out.set(m[1]!, (out.get(m[1]!) ?? '') + '|' + s.slice(from, i).replace(/\s+/g, ''))
  }
  return out
}

/** Who else uses the function whose signature, or whose call, was just changed. */
function callers(store: Store, linker: Linker, path: string, before: string, after: string, first: number, last: number, seen: Seen): string[] {
  const names = new Set<string>()
  const changed = store.inFile(path).find(d => d.line >= first && d.line <= last && /function|method/.test(d.kind))
  const head = (s: string, name: string) => new RegExp(`\\b${name.replace(/\$/g, '\\$')}\\s*[(=<][^{]*`).exec(s)?.[0]?.replace(/\s+/g, ' ').split(/\)\s*(?:->|:|=>|\{)/)[0]
  if (changed && head(before, changed.name) !== undefined && head(before, changed.name) !== head(after, changed.name)) names.add(changed.name)
  // A call that got other arguments: the other calls may need them too.
  else {
    // The edited calls with their arguments. One that looks the same before and after is not what the edit is about.
    const was = calls(before), is = calls(after)
    for (const [name, args] of was) if (is.has(name) && is.get(name) !== args) names.add(name)
    // The edit may sit inside the brackets of a call that starts a few lines higher.
    const text = linker.read(path).split('\n')
    let depth = 0
    for (let n = first - 1, k = 0; !names.size && n > 0 && k < 8; n--, k++) {
      const l = text[n - 1]!
      for (let i = l.length - 1; i >= 0 && depth >= 0; i--) {
        if (l[i] === ')') depth++
        if (l[i] === '(' && --depth < 0) names.add(/([A-Za-z_$][\w$]*)\s*$/.exec(l.slice(0, i))?.[1] ?? '')
      }
      if (depth < 0) break
    }
  }
  const out: string[] = []
  for (const name of names) {
    const defs = store.named(name).filter(d => !TEST.test(d.path) && /function|method/.test(d.kind))
    if (defs.length !== 1 || out.length > 8) continue
    const d = defs[0]!
    // A list of its uses was already shown in this chat.
    if (seen.has(`${d.path}#${full(d)}`) || !seen.once(`callers ${d.path}#${full(d)}`)) continue
    const u = linker.uses(d)
    const near = [...u.sure, ...u.unsure].filter(x => !TEST.test(x.path) && !isImport(x.text) && !/^[\w$]+,?$/.test(x.text) && !(x.path === path && x.line >= first - 8 && x.line <= last + 2))
    if (!near.length || near.length > 15 || u.cut) continue
    out.push(`- ${clean(name)} is also used at:`, ...near.slice(0, 8).map(x => { const f = enclosing(store, x.path, x.line); return `    ${clean(x.path)}:${x.line}${f ? ` (${clean(full(f))})` : ''}` }), ...(near.length > 8 ? [`    +${near.length - 8} more`] : []))
  }
  return out
}
