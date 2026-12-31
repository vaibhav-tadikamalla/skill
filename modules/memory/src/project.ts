import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';

export interface Project {
  /** Names the project. All worktrees of one repository share it. */
  readonly id: string;
  /** The checkout we are in, to look for files. */
  readonly root: string;
  readonly commit: string | null;
}

const read = (path: string): string => readFileSync(path, 'utf8').trim();

/** Reads the .git folder directly: starting git on every prompt would cost more than all other work here. */
export function findProject(cwd: string): Project {
  const start = realpathSync(cwd);
  for (let dir = start; ; dir = dirname(dir)) {
    const dotGit = join(dir, '.git');
    if (existsSync(dotGit)) {
      try {
        const gitDir = statSync(dotGit).isDirectory() ? dotGit : resolve(dir, read(dotGit).replace(/^gitdir:\s*/, ''));
        const commonFile = join(gitDir, 'commondir');
        const common = existsSync(commonFile) ? resolve(gitDir, read(commonFile)) : gitDir;
        return { id: realpathSync(common), root: dir, commit: headCommit(gitDir, common) };
      } catch {
        return { id: dotGit, root: dir, commit: null };
      }
    }
    if (dirname(dir) === dir) return { id: start, root: start, commit: null };
  }
}

function headCommit(gitDir: string, common: string): string | null {
  try {
    const head = read(join(gitDir, 'HEAD'));
    if (!head.startsWith('ref: ')) return head.slice(0, 12);
    return read(join(common, head.slice(5))).slice(0, 12);
  } catch {
    return null; // a packed branch or no commit yet: the date is enough
  }
}

const PATH = /(?:[\w@.-]+\/)*[\w@-][\w@.-]*\.[A-Za-z]\w{0,9}\b/g;

/** The files a text names that exist now. Folders are left out: they come and go. */
export function filesNamed(text: string, root: string): string[] {
  const found = new Set<string>();
  for (const [name] of text.matchAll(PATH)) if (inside(name, root) && existsSync(join(root, name))) found.add(name);
  return [...found].slice(0, 8);
}

export const missingFiles = (names: readonly string[], root: string): string[] =>
  names.filter((name) => inside(name, root) && !existsSync(join(root, name)));

const inside = (name: string, root: string): boolean => !isAbsolute(name) && resolve(root, name).startsWith(root + sep);

/** Outside the repository, so notes are never committed; outside the plugin, so removing it keeps them. */
export const notesFolder = (): string =>
  join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'memory-notes');
