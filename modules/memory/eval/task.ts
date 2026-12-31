import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export type Files = Record<string, string>;

export interface Task {
  id: string;
  /** "needs": the last chat repeats the mistake without memory. "changed": a fact was replaced. "none": memory should stay out of the way. */
  kind: 'needs' | 'changed' | 'none';
  /** The project, put back to this state before each chat, as if earlier work sat on another branch. */
  files: Files;
  /** Each chat is a list of user messages. Only the last chat is checked. */
  chats: string[][];
  /** Throws when the project is not right. Hidden from Claude. */
  check: (project: Project) => Promise<void>;
  /** Hand-written results that must pass and must fail, to test the check itself. */
  good: Files;
  bad: Files;
}

export class Project {
  readonly dir: string;
  constructor(dir: string) {
    this.dir = dir;
  }
  // biome-ignore lint: the code under test has no types
  load = (file: string): Promise<any> => import(`${pathToFileURL(join(this.dir, file)).href}?${Math.random()}`);
  read = (file: string): string => readFileSync(join(this.dir, file), 'utf8');
}

export function writeFiles(dir: string, files: Files): void {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
}
