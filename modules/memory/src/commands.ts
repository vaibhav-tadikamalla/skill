import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { save } from './capture.ts';
import { missingFiles, type Project } from './project.ts';
import { pick } from './recall.ts';
import type { Note, Store } from './store.ts';

const COMMAND = /^\s*\/memory:notes\b\s*([\s\S]*)$/;
const HELP = 'Commands: /memory:notes [list | show 3 | history | edit 3 new text | forget 3 | off | on]';

export const isOff = (folder: string): boolean => existsSync(join(folder, 'off'));

/** What the user typed after /memory:notes, or null for any other prompt. */
export const commandIn = (prompt: string): string | null => COMMAND.exec(prompt)?.[1].trim() ?? null;

const line = (note: Note): string =>
  `#${note.id}  ${note.created_at.slice(0, 10)}  ${note.text}${note.replaced_by ? `  (replaced by #${note.replaced_by})` : ''}`;

export function runCommand(input: string, store: Store, project: Project, folder: string, session: string): string {
  const [, verb = '', rest = ''] = /^(\S*)\s*([\s\S]*)$/.exec(input) ?? [];
  const [, idText = '', text = ''] = /^#?(\d*)\s*([\s\S]*)$/.exec(rest) ?? [];
  const note = idText ? store.get(project.id, Number(idText)) : undefined;
  switch (verb.toLowerCase()) {
    case '':
    case 'list': {
      const notes = store.live(project.id);
      const state = isOff(folder) ? 'Memory is OFF. Turn it on with /memory:notes on\n' : '';
      if (notes.length === 0) return `${state}No notes for this project yet. Correct Claude once and a note appears.`;
      const { leftOut } = pick('', notes, []);
      const full = leftOut > 0 ? `\nA new chat has no room for all of them: it leaves out about ${leftOut}, the older ones that share few words with the request. Forget what you no longer need.` : '';
      return `${state}${notes.length} note(s) for this project:\n${notes.map(line).join('\n')}\n${full}\n${HELP}\nStored in ${folder}`;
    }
    case 'history':
      return store.all(project.id).map(line).join('\n') || 'No notes for this project yet.';
    case 'off':
      writeFileSync(join(folder, 'off'), '');
      return 'Memory is off in all projects. Your notes are kept. Turn it on with /memory:notes on';
    case 'on':
      rmSync(join(folder, 'off'), { force: true });
      return 'Memory is on.';
    case 'show':
    case 'edit':
    case 'forget':
      break;
    default:
      return `Unknown command "${verb}". ${HELP}`;
  }
  if (!note) return `There is no note ${idText ? `#${idText}` : 'with that number'} in this project. ${HELP}`;
  if (verb === 'forget') {
    const count = store.forget(project.id, note.id);
    return `Deleted note #${note.id}${count > 1 ? ` and ${count - 1} older version(s)` : ''}.`;
  }
  if (verb === 'edit') {
    if (note.replaced_by) return `Note #${note.id} is old. Edit #${note.replaced_by} instead.`;
    if (!text.trim()) return `Write the new text after the number: /memory:notes edit ${note.id} new text`;
    const done = save(store, project, session, 'edited by the user', { text: text.trim(), when: note.when_words, replaces: [note.id] });
    return 'refused' in done ? `Not changed: ${done.refused}.` : `Note #${note.id} is now #${done.id}: ${done.text}`;
  }
  const gone = missingFiles(JSON.parse(note.refs), project.root);
  return [
    line(note),
    `When there are too many notes, shown first for requests that mention: ${note.when_words || '(only words of the note)'}`,
    `Your words: ${note.source}`,
    `Saved ${note.created_at}${note.commit_id ? ` at commit ${note.commit_id}` : ''}, chat ${note.session}`,
    ...(gone.length > 0 ? [`Warning: ${gone.join(', ')} no longer exists`] : []),
  ].join('\n');
}
