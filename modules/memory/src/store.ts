import { chmodSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

export interface Note {
  id: number;
  project: string;
  text: string;
  when_words: string;
  /** JSON list of files that existed when the note was saved. */
  refs: string;
  /** The user's words that led to it, cleaned. */
  source: string;
  session: string;
  commit_id: string | null;
  created_at: string;
  replaced_by: number | null;
}
export type NewNote = Omit<Note, 'id' | 'replaced_by'>;

export interface Turn {
  /** The user's cleaned words when this turn asked for a note, else null. */
  asked: string | null;
  /** Notes this chat has already seen. */
  shown: number[];
}

const DAY = 86_400_000;

export class Store {
  readonly db: DatabaseSync;

  constructor(folder: string) {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    // Asked for here and not imported, so a Node without SQLite ends in the caller's error log, not in a crash at start.
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const file = join(folder, 'memory.db');
    this.db = new DatabaseSync(file);
    chmodSync(file, 0o600);
    // secure_delete: a forgotten note is overwritten, not only unlinked. AUTOINCREMENT: a number is never used twice.
    this.db.exec(`
      PRAGMA busy_timeout = 2000; PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT NOT NULL, text TEXT NOT NULL, when_words TEXT NOT NULL,
        refs TEXT NOT NULL, source TEXT NOT NULL, session TEXT NOT NULL, commit_id TEXT, created_at TEXT NOT NULL,
        replaced_by INTEGER);
      CREATE INDEX IF NOT EXISTS notes_live ON notes (project) WHERE replaced_by IS NULL;
      CREATE TABLE IF NOT EXISTS turns (session TEXT PRIMARY KEY, asked TEXT, shown TEXT NOT NULL, at INTEGER NOT NULL);
    `);
  }

  close(): void {
    this.db.close();
  }

  private transaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /** Notes still true, newest first. */
  live(project: string): Note[] {
    return this.db
      .prepare('SELECT * FROM notes WHERE project = ? AND replaced_by IS NULL ORDER BY id DESC')
      .all(project) as unknown as Note[];
  }

  all(project: string): Note[] {
    return this.db.prepare('SELECT * FROM notes WHERE project = ? ORDER BY id DESC').all(project) as unknown as Note[];
  }

  get(project: string, id: number): Note | undefined {
    return this.db.prepare('SELECT * FROM notes WHERE project = ? AND id = ?').get(project, id) as Note | undefined;
  }

  /** Saves a note and retires the ones it replaces, together or not at all. */
  add(note: NewNote, replaces: readonly number[]): number {
    return this.transaction(() => {
      const { lastInsertRowid } = this.db
        .prepare(
          'INSERT INTO notes (project, text, when_words, refs, source, session, commit_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(note.project, note.text, note.when_words, note.refs, note.source, note.session, note.commit_id, note.created_at);
      const id = Number(lastInsertRowid);
      const retire = this.db.prepare(
        'UPDATE notes SET replaced_by = ? WHERE project = ? AND id = ? AND id != ? AND replaced_by IS NULL',
      );
      for (const old of replaces) retire.run(id, note.project, old, id);
      return id;
    });
  }

  /** Really deletes the note and the older versions behind it, so a wrong fact cannot come back. */
  forget(project: string, id: number): number {
    return this.transaction(() => {
      const { changes } = this.db
        .prepare(
          `WITH RECURSIVE chain(id) AS (SELECT id FROM notes WHERE project = ?1 AND id = ?2
             UNION SELECT n.id FROM notes n JOIN chain c ON n.replaced_by = c.id)
           DELETE FROM notes WHERE project = ?1 AND id IN (SELECT id FROM chain)`,
        )
        .run(project, id);
      return Number(changes);
    });
  }

  turn(session: string): Turn {
    const row = this.db.prepare('SELECT asked, shown FROM turns WHERE session = ?').get(session) as
      | { asked: string | null; shown: string }
      | undefined;
    return row ? { asked: row.asked, shown: JSON.parse(row.shown) } : { asked: null, shown: [] };
  }

  setTurn(session: string, turn: Turn): void {
    this.db
      .prepare('INSERT OR REPLACE INTO turns (session, asked, shown, at) VALUES (?, ?, ?, ?)')
      .run(session, turn.asked, JSON.stringify(turn.shown), Date.now());
    this.db.prepare('DELETE FROM turns WHERE at < ?').run(Date.now() - 30 * DAY);
  }
}
