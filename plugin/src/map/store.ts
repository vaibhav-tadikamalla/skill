// The index: one SQLite file per project, brought up to date by `refresh` before every answer.
import { DatabaseSync } from 'node:sqlite'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from '../config.ts'
import { extract, langOf, type Import } from './extract.ts'
import { words } from './words.ts'

// Raise when the meaning of stored rows changes; an older index is then rebuilt.
const SCHEMA = 1
const MAX_BYTES = 512 * 1024
// A file edited this soon after indexing may keep the same time, so it is read again.
const RACY_MS = 2000

export interface DefRow {
  id: number; name: string; kind: string; parent: string; line: number; end: number; sig: string; path: string
}

const indexFile = (root: string) => join(dataDir(), createHash('sha256').update(root).digest('hex').slice(0, 16) + '.db')

const lockFile = (root: string) => indexFile(root).replace(/db$/, 'lock')
/** True while another process builds this index. A lock whose owner is gone, or older than ten minutes, does not count. */
export function building(root: string): boolean {
  try {
    const f = lockFile(root)
    if (Date.now() - statSync(f).mtimeMs > 600_000) return false
    const pid = Number(readFileSync(f, 'utf8'))
    if (!pid) return true // made a moment ago, not written yet
    process.kill(pid, 0)
    return true
  } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM' }
}
/** Takes the right to build. Many windows may ask at once: one gets it. */
export function claim(root: string): boolean {
  mkdirSync(dataDir(), { recursive: true, mode: 0o700 })
  if (building(root)) return false
  rmSync(lockFile(root), { force: true })
  try { writeFileSync(lockFile(root), String(process.pid), { flag: 'wx', mode: 0o600 }); return true } catch { return false }
}
export const release = (root: string) => rmSync(lockFile(root), { force: true })
/** Throws a damaged index away. */
export const discard = (root: string) => { for (const end of ['', '-wal', '-shm']) rmSync(indexFile(root) + end, { force: true }) }

export function git(root: string, args: string[], okCodes: number[] = [0]): string {
  try {
    // Settings in a hostile project could name programs for git to start; these calls need none of them.
    return execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], timeout: 4000,
    })
  } catch (e) {
    const err = e as { status?: number; stdout?: string }
    if (err.status !== undefined && err.status !== null && okCodes.includes(err.status)) return err.stdout ?? ''
    throw e
  }
}

export function projectRoot(cwd: string): string | undefined {
  try { return realpathSync(git(cwd, ['rev-parse', '--show-toplevel']).replace(/\n$/, '')) } catch { return undefined }
}

const IGNORED = /(^|\/)(node_modules|vendor|third_party|dist|build|out|coverage|\.next)\/|\.min\.[cm]?js$|\.d\.ts$/

export function sourceFiles(root: string): string[] {
  const all = git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0')
  return [...new Set(all)].filter(f => f && langOf(f) && !IGNORED.test(f))
}

export class Store {
  readonly db: DatabaseSync
  readonly root: string
  files: string[] = []

  constructor(root: string, file?: string) {
    this.root = root
    if (!file) {
      mkdirSync(dataDir(), { recursive: true, mode: 0o700 })
      file = indexFile(root)
    }
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA busy_timeout=500; PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL')
    const v = this.db.prepare('PRAGMA user_version').get() as { user_version: number }
    if (v.user_version !== SCHEMA) this.create()
  }

  private create() {
    this.db.exec(`BEGIN IMMEDIATE;
      DROP TABLE IF EXISTS files; DROP TABLE IF EXISTS defs; DROP TABLE IF EXISTS search;
      CREATE TABLE files(id INTEGER PRIMARY KEY, path TEXT UNIQUE, size INT, mtime REAL, seen REAL, imports TEXT);
      CREATE TABLE defs(id INTEGER PRIMARY KEY, file INT, name TEXT, kind TEXT, parent TEXT, line INT, end INT, sig TEXT);
      CREATE INDEX defs_name ON defs(name); CREATE INDEX defs_file ON defs(file);
      CREATE VIRTUAL TABLE search USING fts5(name, path, doc, body, content='', contentless_delete=1, tokenize='porter unicode61');
      PRAGMA user_version=${SCHEMA}; COMMIT`)
  }

  /** Files that differ from the index. Costs one stat per source file. */
  pending(): { changed: { path: string; size: number; mtime: number }[]; gone: number[] } {
    const known = new Map<string, { id: number; size: number; mtime: number; seen: number }>()
    for (const r of this.db.prepare('SELECT id, path, size, mtime, seen FROM files').all() as any[]) known.set(r.path, r)
    const changed = [], files = []
    for (const path of sourceFiles(this.root)) {
      const st = lstatSync(join(this.root, path), { throwIfNoEntry: false })
      if (!st?.isFile() || st.size > MAX_BYTES) continue
      files.push(path)
      const k = known.get(path)
      known.delete(path)
      // ctime, not mtime: a tool can put an old mtime back after an edit, but not an old ctime.
      if (!k || k.size !== st.size || k.mtime !== st.ctimeMs || k.seen - k.mtime < RACY_MS)
        changed.push({ path, size: st.size, mtime: st.ctimeMs })
    }
    this.files = files
    return { changed, gone: [...known.values()].map(k => k.id) }
  }

  /** Brings the index up to date. Returns false, changing nothing, when more than `limit` files differ. */
  async refresh(limit = Infinity): Promise<boolean> {
    const { changed, gone } = this.pending()
    if (changed.length > limit) return false
    if (!changed.length && !gone.length) return true
    const facts = []
    for (const c of changed) {
      const seen = Date.now()
      try {
        const text = readFileSync(join(this.root, c.path), 'utf8')
        facts.push({ ...c, seen, ...(await extract(c.path, text)) })
      } catch { facts.push({ ...c, seen, defs: [], imports: [] }) }
    }
    const db = this.db
    const oldId = db.prepare('SELECT id FROM files WHERE path=?')
    const dropSearch = db.prepare('DELETE FROM search WHERE rowid IN (SELECT id FROM defs WHERE file=?)')
    const dropDefs = db.prepare('DELETE FROM defs WHERE file=?')
    const dropFile = db.prepare('DELETE FROM files WHERE id=?')
    const addFile = db.prepare('INSERT INTO files(path,size,mtime,seen,imports) VALUES(?,?,?,?,?)')
    const addDef = db.prepare('INSERT INTO defs(file,name,kind,parent,line,end,sig) VALUES(?,?,?,?,?,?,?)')
    const addSearch = db.prepare('INSERT INTO search(rowid,name,path,doc,body) VALUES(?,?,?,?,?)')
    const drop = (id: number) => { dropSearch.run(id); dropDefs.run(id); dropFile.run(id) }
    db.exec('BEGIN IMMEDIATE')
    try {
      for (const id of gone) drop(id)
      for (const f of facts) {
        const old = oldId.get(f.path) as { id: number } | undefined
        if (old) drop(old.id)
        const id = addFile.run(f.path, f.size, f.mtime, f.seen, JSON.stringify(f.imports)).lastInsertRowid
        const pathWords = words(f.path)
        for (const d of f.defs) {
          const row = addDef.run(id, d.name, d.kind, d.parent, d.line, d.end, d.sig).lastInsertRowid
          addSearch.run(row, words(`${d.name} ${d.parent}`), pathWords, words(d.doc), words(d.body))
        }
      }
      db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
    return true
  }

  named(name: string): DefRow[] {
    return this.db.prepare(`SELECT d.id,d.name,d.kind,d.parent,d.line,d.end,d.sig,f.path FROM defs d JOIN files f ON f.id=d.file
      WHERE d.name=? ORDER BY f.path,d.line`).all(name) as unknown as DefRow[]
  }
  inFile(path: string): DefRow[] {
    return this.db.prepare(`SELECT d.id,d.name,d.kind,d.parent,d.line,d.end,d.sig,f.path FROM defs d JOIN files f ON f.id=d.file
      WHERE f.path=? ORDER BY d.line`).all(path) as unknown as DefRow[]
  }
  imports(path: string): Import[] {
    const r = this.db.prepare('SELECT imports FROM files WHERE path=?').get(path) as { imports: string } | undefined
    return r ? JSON.parse(r.imports) : []
  }
  search(match: string, limit: number): (DefRow & { score: number })[] {
    return this.db.prepare(`SELECT d.id,d.name,d.kind,d.parent,d.line,d.end,d.sig,f.path, bm25(search,8.0,4.0,3.0,1.0) AS score
      FROM search JOIN defs d ON d.id=search.rowid JOIN files f ON f.id=d.file
      WHERE search MATCH ? ORDER BY score LIMIT ?`).all(match, limit) as any
  }
  /** Which of these definitions match. */
  having(match: string, ids: number[]): number[] {
    const rows = this.db.prepare('SELECT rowid AS id FROM search WHERE search MATCH ? AND rowid IN (SELECT value FROM json_each(?))').all(match, JSON.stringify(ids))
    return rows.map(r => Number(r.id))
  }
  /** How many definitions match, to tell rare words from common ones. */
  frequency(match: string): number {
    return (this.db.prepare('SELECT count(*) AS n FROM search WHERE search MATCH ?').get(match) as { n: number }).n
  }
  size(): number { return (this.db.prepare('SELECT count(*) AS n FROM defs').get() as { n: number }).n }
  close() { this.db.close() }
}
