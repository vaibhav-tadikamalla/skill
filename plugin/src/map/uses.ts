// Finds who uses a definition: a live grep, then imports decide which definition each match means.
import { readFileSync, realpathSync } from 'node:fs'
import { join, posix, sep } from 'node:path'
import type { Import } from './extract.ts'
import { git, type DefRow, type Store } from './store.ts'

export interface Use { path: string; line: number; text: string; sure: boolean }
export interface Uses {
  sure: Use[]; unsure: Use[]
  /** Comments and strings in source files that contain the name. */
  text: Use[]
  /** Other files, such as docs, that contain the name. */
  docs: { path: string; line: number }[]
  /** Lines where the name means a different definition. */
  other: number
  cut: boolean
}

const MAX_MATCHES = 4000
const SOURCE = ['*.ts', '*.tsx', '*.mts', '*.cts', '*.js', '*.jsx', '*.mjs', '*.cjs', '*.py']
// Members that built-in objects also have: `x.map` says nothing about which `map` it is.
const BUILTIN = new Set(`add all any append apply bind call catch clear close concat copy count delete digest encode decode end entries every
exec extend filter find finally flat flush forEach format from get has includes index indexOf insert items join keys length map match name next
open parse pop push read reduce remove replace reset resolve reverse search send set size slice some sort splice split start stop strip
test then toString trim type update value values write`.split(/\s+/))

export class Linker {
  private files: Set<string>
  private bySuffix = new Map<string, string[]>()
  private aliases: { prefix: string; suffix: string; targets: string[]; scope: string }[] = []
  private packages: { name: string; dir: string }[] = []
  private importCache = new Map<string, Import[]>()
  private store: Store

  constructor(store: Store) {
    this.store = store
    this.files = new Set(store.files)
    for (const f of store.files) if (f.endsWith('.py')) {
      const base = posix.basename(f) === '__init__.py' ? posix.basename(posix.dirname(f)) : posix.basename(f, '.py')
      this.bySuffix.set(base, [...(this.bySuffix.get(base) ?? []), f])
    }
    this.readConfig()
  }

  private readConfig() {
    let list: string[]
    try { list = git(this.store.root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*tsconfig*.json', '*jsconfig.json', '*package.json']).split('\0') } catch { return }
    for (const f of list.filter(f => f && !f.includes('node_modules/')).slice(0, 300)) {
      const dir = posix.dirname(f) === '.' ? '' : posix.dirname(f)
      try {
        const text = this.read(f)
        if (posix.basename(f) === 'package.json') {
          const name = JSON.parse(text).name
          if (typeof name === 'string') this.packages.push({ name, dir })
          continue
        }
        const opt = JSON.parse(stripJson(text)).compilerOptions ?? {}
        const base = posix.join(dir, String(opt.baseUrl ?? '.'))
        for (const [k, v] of Object.entries(opt.paths ?? {})) {
          const [prefix = '', suffix = ''] = k.split('*')
          this.aliases.push({ prefix, suffix, targets: (v as string[]).map(t => posix.join(base, t)), scope: dir })
        }
        if (opt.baseUrl) this.aliases.push({ prefix: '', suffix: '', targets: [posix.join(base, '*')], scope: dir })
      } catch { /* a broken config only means fewer sure links */ }
    }
    // The closest config wins, then the longest alias.
    this.aliases.sort((a, b) => b.scope.length - a.scope.length || b.prefix.length - a.prefix.length)
  }

  read(path: string): string {
    const full = realpathSync(join(this.store.root, path))
    if (!full.startsWith(this.store.root + sep)) throw new Error('outside the project')
    return readFileSync(full, 'utf8')
  }

  imports(path: string): Import[] {
    let i = this.importCache.get(path)
    if (!i) this.importCache.set(path, i = this.store.imports(path))
    return i
  }

  private script(base: string): string | undefined {
    const p = posix.normalize(base)
    const bare = p.replace(/\.(js|jsx|mjs|cjs)$/, '')
    for (const c of [p, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'].flatMap(e => [p + e, bare + e])])
      if (this.files.has(c)) return c
    return undefined
  }

  /** The project file a module name points to, or undefined when it is outside the project or unknown. */
  module(from: string, name: string): string | undefined {
    if (from.endsWith('.py')) {
      const dots = /^\.*/.exec(name)![0].length
      const parts = name.slice(dots).split('.').filter(Boolean)
      if (dots) {
        let dir = posix.dirname(from)
        for (let i = 1; i < dots; i++) dir = posix.dirname(dir)
        const p = posix.join(dir, ...parts)
        return [p + '.py', p + '/__init__.py'].find(c => this.files.has(c))
      }
      const tail = parts.join('/')
      const hits = (this.bySuffix.get(parts.at(-1) ?? '') ?? []).filter(f => {
        const m = f.replace(/(\/__init__)?\.py$/, '')
        return m === tail || m.endsWith('/' + tail)
      })
      return hits.sort((a, b) => a.length - b.length)[0]
    }
    if (name.startsWith('.')) return this.script(posix.join(posix.dirname(from), name))
    for (const a of this.aliases) {
      if (a.scope && !from.startsWith(a.scope + '/')) continue
      if (!name.startsWith(a.prefix) || !name.endsWith(a.suffix)) continue
      const star = name.slice(a.prefix.length, name.length - a.suffix.length)
      for (const t of a.targets) { const hit = this.script(t.replace('*', () => star)); if (hit) return hit }
    }
    const pkg = this.packages.find(p => name === p.name || name.startsWith(p.name + '/'))
    if (pkg) {
      const rest = name.slice(pkg.name.length)
      for (const d of ['src' + rest, '.' + rest, 'lib' + rest]) { const hit = this.script(posix.join(pkg.dir, d)); if (hit) return hit }
    }
    return undefined
  }

  /** The file and name that `name`, exported by `path`, really comes from. Follows re-exports. */
  origin(path: string, name: string, depth = 0): { path: string; name: string } | undefined {
    if (depth > 6) return undefined
    if (this.store.inFile(path).some(d => d.name === name && !d.parent)) return { path, name }
    const stars: string[] = []
    for (const i of this.imports(path)) {
      if (i.local === name) {
        const target = i.module === '.' ? path : this.module(path, i.module)
        if (!target) return undefined
        if (i.imported === '*') return { path: target, name: '*' }
        if (target === path && i.imported === name) return undefined
        return this.origin(target, i.imported, depth + 1) ?? { path: target, name: i.imported }
      }
      if (i.local === '*') stars.push(i.module)
    }
    for (const m of stars) {
      const target = this.module(path, m)
      const hit = target && target !== path ? this.origin(target, name, depth + 1) : undefined
      if (hit) return hit
    }
    return undefined
  }

  uses(def: DefRow): Uses {
    const top = !def.parent
    const out: Uses = { sure: [], unsure: [], text: [], docs: this.docs(def.name), other: 0, cut: false }
    const same = this.store.named(def.name)
    const alone = same.filter(d => d.kind !== 'field' && d.kind !== 'attribute').length <= 1
    const raw = git(this.store.root, ['grep', '-zInwF', '--untracked', '--no-color', '-e', def.name, '--', ...SOURCE], [0, 1])
    const byFile = new Map<string, { line: number; text: string }[]>()
    let n = 0
    for (const row of raw.split('\n')) {
      const [path, line, text] = row.split('\0')
      if (!path || !line || text === undefined || !this.files.has(path)) continue
      if (++n > MAX_MATCHES) { out.cut = true; break }
      byFile.set(path, [...(byFile.get(path) ?? []), { line: Number(line), text }])
    }
    for (const [path, rows] of byFile) this.sort(def, path, rows, top, alone, same.filter(d => d.path === path && d.id !== def.id), out)
    return out
  }

  private sort(def: DefRow, path: string, rows: { line: number; text: string }[], top: boolean, alone: boolean, twins: DefRow[], out: Uses) {
    const name = def.name
    const locals = this.imports(path)
    // What the bare name means in this file: this definition, another one, or unknown.
    let bare: 'this' | 'other' | 'unknown' = path === def.path && top ? 'this' : 'unknown'
    const spaces = new Set<string>()
    if (top) for (const i of locals) {
      // Python: `from package import module` brings in a file, not a name.
      const file = path.endsWith('.py') && i.imported !== '*' ? this.module(path, i.module.replace(/([^.])$/, '$1.') + i.imported) : undefined
      if (file) { if (file === def.path) spaces.add(i.local); continue }
      const target = i.module === '.' ? path : this.module(path, i.module)
      if (i.imported === '*' && i.local !== '*') {
        if (target && this.origin(target, name)?.path === def.path) spaces.add(i.local)
      } else if (i.local === name || i.imported === name) {
        const o = target ? this.origin(target, i.imported) ?? { path: target, name: i.imported } : undefined
        const same = !!o && o.path === def.path && o.name === name
        if (same) { bare = 'this'; if (i.local !== name) this.renamed(path, i.local, rows) }
        else if (i.local === name && path !== def.path) bare = 'other'
      } else if (i.local === '*' && target && bare === 'unknown' && this.origin(target, name)?.path === def.path) bare = 'this'
    }
    if (top && bare === 'unknown' && path !== def.path && this.store.inFile(path).some(d => d.name === name && !d.parent)) bare = 'other'
    for (const r of rows) {
      if (path === def.path && r.line === def.line) continue
      const kind = mention(r.text, name)
      if (kind === 'none') { out.text.push({ path, line: r.line, text: r.text.trim(), sure: false }); continue }
      // The line that defines another thing with this name. Decorators can put the name a few lines lower.
      if (kind === 'plain' && twins.some(d => r.line >= d.line && r.line <= d.line + 3 && defines(r.text, name))) { out.other++; continue }
      let sure: boolean | undefined
      if (kind === 'member') {
        const owner = new RegExp(`([\\w$.]+)\\??\\.${escape(name)}(?![\\w$])`).exec(r.text)?.[1] ?? ''
        if (spaces.has(owner)) sure = true
        else if (!top && path === def.path && /^(this|self|cls)$/.test(owner)) sure = true
        else if (alone && !top && !BUILTIN.has(name)) sure = true
        else sure = top && !alone ? undefined : false
      } else if (!top) sure = false
      else if (bare === 'this') sure = true
      else if (bare === 'other') sure = undefined
      else sure = false
      const use = { path, line: r.line, text: r.text.trim(), sure: !!sure }
      if (sure) out.sure.push(use)
      else if (sure === false) out.unsure.push(use)
      else out.other++
    }
  }

  private docs(name: string): { path: string; line: number }[] {
    const raw = git(this.store.root, ['grep', '-zInwF', '--untracked', '--no-color', '-m', '3', '-e', name, '--', ...SOURCE.map(g => ':!' + g), ':!*.lock', ':!*lock.json', ':!*lock.yaml'], [0, 1])
    return raw.split('\n').slice(0, 200).flatMap(row => { const [path, line] = row.split('\0'); return path && line ? [{ path, line: Number(line) }] : [] })
  }

  /** Adds the lines that use a definition under another local name. */
  private renamed(path: string, local: string, rows: { line: number; text: string }[]) {
    let text: string
    try { text = this.read(path) } catch { return }
    const re = new RegExp(`(?<![\\w$.])${escape(local)}(?![\\w$])`)
    text.split('\n').forEach((t, i) => {
      if (re.test(t) && !rows.some(r => r.line === i + 1)) rows.push({ line: i + 1, text: t })
    })
    rows.sort((a, b) => a.line - b.line)
  }
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const defines = (line: string, name: string) =>
  new RegExp(`(^|[\\s*])(def|function|class|const|let|var|type|interface|async|static|get|set|public|private|protected)\\s+\\*?${escape(name)}\\b|^\\s*${escape(name)}\\s*[<(=:]`).test(line)

/** Is the name in this line a plain name, a member (`x.name`), or only inside a comment or a string? */
export function mention(line: string, name: string): 'plain' | 'member' | 'none' {
  if (/^\s*(\/\/|\*|\/\*|#)/.test(line)) return 'none'
  const code = line.replace(/(['"])(?:\\.|(?!\1).)*\1/g, m => m[0] + ' '.repeat(m.length - 2) + m[0]).replace(/\/\/.*$|\s#\s.*$/, '')
  const re = new RegExp(`(?<![\\w$])${escape(name)}(?![\\w$])`, 'g')
  let member = false, m: RegExpExecArray | null
  while ((m = re.exec(code))) { if (code[m.index - 1] === '.' && code[m.index - 2] !== '.') member = true; else return 'plain' }
  // A line without the name at all came from a renamed import.
  return member ? 'member' : new RegExp(`(?<![\\w$])${escape(name)}(?![\\w$])`).test(line) ? 'none' : 'plain'
}

function stripJson(s: string): string {
  return s.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, str) => str ?? '').replace(/,(\s*[}\]])/g, '$1')
}
