// What this chat has already been shown, so it is not sent twice. One small file per chat; losing it only means a repeat.
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from '../config.ts'

interface Data { code: Record<string, string[]>; lists: Record<string, string[]>; said: string[] }
const MAX_BYTES = 2_000_000, KEEP_DAYS = 7

export class Seen {
  private data: Data = { code: {}, lists: {}, said: [] }
  private file?: string

  /** Without an id nothing is remembered between calls. */
  constructor(id?: string) {
    if (!id) return
    this.file = join(dataDir(), 'chats', createHash('sha256').update(id).digest('hex').slice(0, 24) + '.json')
    try { const d = JSON.parse(readFileSync(this.file, 'utf8')); if (d.code && d.lists && Array.isArray(d.said)) this.data = d } catch { /* a new chat */ }
  }

  /**
   * The rows (`12\tcode`) of a definition that this chat has not seen. `now` is its full current text.
   * Old text that is no longer in the file is forgotten, so code that changes back is shown again.
   */
  code(key: string, rows: string[], now: string[]): { rows: string[]; before: boolean } {
    const text = (r: string) => r.replace(/^\d+\t/, '')
    const old = this.data.code[key]
    if (!old) { this.data.code[key] = rows.filter(r => /^\d+\t/.test(r)).map(text); return { rows, before: false } }
    const left = count(now)
    const kept = old.filter(t => take(left, t))
    const known = count(kept)
    const fresh = rows.filter(r => /^\d+\t/.test(r) && !take(known, text(r)))
    this.data.code[key] = [...kept, ...fresh.map(text)]
    const gone = old.length - kept.length
    const out = fresh.filter(r => text(r).trim())
    if (gone) out.push(`(${gone} line${gone > 1 ? 's' : ''} shown above ${gone > 1 ? 'are' : 'is'} no longer there)`)
    return { rows: out, before: true }
  }

  /** The entries of a list that are new or different. Moved line numbers alone do not count. */
  list(key: string, groups: string[][]): string[][] {
    const plain = (g: string[]) => g.map(r => r.replace(/^(\s*)\d+(\t|: )/, '$1').replace(/\d+(?=,|$| \()/g, '#')).join('\n')
    const old = new Set(this.data.lists[key])
    // The same place may be written in a longer or a shorter form; both stay known.
    this.data.lists[key] = [...new Set([...old, ...groups.map(plain)])].slice(-400)
    return groups.filter(g => !old.has(plain(g)))
  }

  has(key: string) { return !!this.data.code[key] || !!this.data.lists[key] }

  said(what: string) { return this.data.said.includes(what) }

  /** True the first time only. */
  once(what: string): boolean {
    if (this.data.said.includes(what)) return false
    this.data.said.push(what)
    return true
  }

  save() {
    if (!this.file) return
    const s = JSON.stringify(this.data)
    if (s.length > MAX_BYTES) return this.clear()
    const dir = join(dataDir(), 'chats')
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const tmp = `${this.file}.${process.pid}`
    writeFileSync(tmp, s, { mode: 0o600 })
    renameSync(tmp, this.file)
  }

  /** The chat was emptied or summarised: what was shown is no longer there. */
  clear() {
    this.data = { code: {}, lists: {}, said: [] }
    try {
      if (this.file) rmSync(this.file, { force: true })
      const dir = join(dataDir(), 'chats'), old = Date.now() - KEEP_DAYS * 864e5
      for (const f of readdirSync(dir)) if (statSync(join(dir, f)).mtimeMs < old) rmSync(join(dir, f), { force: true })
    } catch { /* nothing to tidy */ }
  }
}

function count(xs: string[]) { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m }
function take(m: Map<string, number>, x: string) { const n = m.get(x) ?? 0; if (!n) return false; m.set(x, n - 1); return true }
