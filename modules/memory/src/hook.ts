// The only program of this plugin. Claude Code starts it on every prompt and at the end of every turn.
// Rule: whatever goes wrong here, the user's work goes on. So every failure is logged and the exit code is always 0.
import { appendFileSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { memoryLines, REMINDER, REQUEST, save, soundsLasting, typedWords } from './capture.ts';
import { commandIn, isOff, runCommand } from './commands.ts';
import { findProject, notesFolder } from './project.ts';
import { pick, render } from './recall.ts';
import { Store } from './store.ts';

interface HookInput {
  hook_event_name?: string;
  source?: string;
  session_id?: string;
  cwd?: string;
  prompt?: string;
  last_assistant_message?: string;
}

const started = performance.now();
const folder = notesFolder();

/** Numbers and events only, never the text of a prompt or note. */
function log(entry: Record<string, unknown>): void {
  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    const file = join(folder, 'log.jsonl');
    if ((statSync(file, { throwIfNoEntry: false })?.size ?? 0) > 500_000) renameSync(file, `${file}.old`);
    const ms = Math.round(performance.now() - started);
    appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), ...entry, ms })}\n`, { mode: 0o600 });
  } catch {
    // nowhere left to report
  }
}

async function main(): Promise<unknown> {
  const input = JSON.parse(readFileSync(0, 'utf8')) as HookInput;
  const { hook_event_name: event, session_id: session = 'unknown', cwd = process.cwd() } = input;
  if (process.env.MEMORY_PLUGIN_OFF === '1') return null;
  const command = event === 'UserPromptSubmit' ? commandIn(input.prompt ?? '') : null;
  if (command === null && isOff(folder)) return null;
  const store = new Store(folder);
  try {
    const project = findProject(cwd);
    if (command !== null) {
      log({ event, session, command: command.split(/\s/)[0] || 'list' });
      return { decision: 'block', reason: runCommand(command, store, project, folder, session), hookSpecificOutput: { hookEventName: event, suppressOriginalPrompt: true } };
    }
    const before = store.turn(session);
    const shown = before?.shown ?? [];
    if (event === 'UserPromptSubmit') {
      const prompt = input.prompt ?? '';
      const picked = pick(prompt, store.live(project.id), shown);
      const { notes } = picked;
      const typed = typedWords(prompt);
      const lasting = typed !== null && soundsLasting(typed);
      // A follow-up is where people correct, often in words no pattern knows. A first message alone stays free.
      const asks = !before?.requested && typed !== null && (before !== null || lasting);
      const requested = asks || (before?.requested ?? false);
      store.setTurn(session, { requested, source: requested ? typed : null, shown: [...shown, ...notes.map((note) => note.id)] });
      const text = [notes.length > 0 ? render(picked, project) : '', asks ? REQUEST : requested && lasting ? REMINDER : ''].filter(Boolean).join('\n\n');
      log({ event, session, shown: notes.map((note) => note.id), leftOut: picked.leftOut, asked: asks || (requested && lasting), chars: text.length });
      return text ? { hookSpecificOutput: { hookEventName: event, additionalContext: text } } : null;
    }
    if (event === 'SessionStart' && input.source === 'compact' && before) {
      // The summary of a long chat may drop the list and our request, so the next message brings both again.
      store.setTurn(session, { ...before, requested: false, shown: [] });
      log({ event, session, reset: true });
      return null;
    }
    if (event === 'Stop' && before && before.source !== null) {
      const source = before.source;
      const results = memoryLines(input.last_assistant_message ?? '').map((written) => save(store, project, session, source, written));
      const saved = results.flatMap((r) => ('id' in r ? [r] : []));
      store.setTurn(session, { ...before, source: null, shown: [...shown, ...saved.map((r) => r.id)] });
      log({ event, session, saved: saved.map((r) => r.id), replaced: saved.flatMap((r) => r.replaced), refused: results.length - saved.length });
      if (results.length === 0) return null;
      const say = results.map((r) =>
        'id' in r
          ? `saved note #${r.id}${r.replaced.length > 0 ? ` (replaces #${r.replaced.join(', #')})` : ''}. Remove it with /memory:notes forget ${r.id}`
          : `not saved: ${r.refused}`,
      );
      return { systemMessage: `memory: ${say.join('; ')}` };
    }
    return null;
  } finally {
    store.close();
  }
}

process.removeAllListeners('warning'); // node:sqlite prints an "experimental" warning
process.on('warning', () => {});
try {
  const output = await main();
  if (output) process.stdout.write(JSON.stringify(output));
} catch (error) {
  log({ error: error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 300) : 'unknown', node: process.version });
}
process.exitCode = 0;
