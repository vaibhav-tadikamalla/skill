import { filesNamed, type Project } from './project.ts';
import { noteWords } from './recall.ts';
import type { Store } from './store.ts';
import { clip, oneLine, similarity } from './text.ts';
import { clean, looksLikeAttack } from './trust.ts';

export const REQUEST =
  "If the user's message states something lasting about this project or how they want work done (a correction, rule, decision or fact that " +
  'a new chat would get wrong), end your final reply with this line:\n' +
  'Memory: <one plain sentence that makes sense alone: what to do, and why if known> | when: <8 to 12 words that a future request or file ' +
  'name would contain when this matters>\n' +
  'If it changes a note you were shown, start it with "Memory (replaces #<number>):". Leave the line out for one-off requests and for secrets.';

// Generous on purpose: a miss loses a lesson, a false alarm costs about 130 tokens in one turn.
const SIGNALS: readonly RegExp[] = [
  /^\W*(?:no|nope|wrong|stop|wait|hmm|actually)\b/i,
  /\b(?:not (?:like that|what|how|right|correct)|that'?s (?:wrong|not|incorrect)|incorrect|mistake)\b/i,
  /\b(?:don'?t|do not|never|always|avoid|must(?:n'?t| not)?|instead of|rather than|prefer|no longer|anymore)\b/i,
  /\b(?:from now on|going forward|in (?:the )?future|next time|every time|remember|don'?t forget|keep in mind|for the record|fyi|heads[- ]up)\b/i,
  /\bwe(?:'ve| have|'re| are)? (?:\w+ )?(?:use|using|don'?t|decided|agreed|chose|switched|switching|moved|moving|changed|migrated|replaced|keep|need|want|store|name|call|write|put|only|dropped|stopped|started)\b/i,
  /\b(?:our|house|team) (?:\w+ )?(?:convention|rule|policy|standard|style|way|pattern|practice|decision)s?\b/i,
  /\bi (?:told|said|asked|prefer|like|hate|want you)\b/i,
  /\b(?:in|for|on) this (?:project|repo|repository|codebase|team)\b/i,
  /\b(?:has|have|is|are|was) (?:now |been )?(?:changed|replaced|deprecated|renamed|moved|migrated|switched)\b/i,
];

/** The words a person typed: no pasted blocks, no code. */
function typedWords(prompt: string): string {
  // Reports from other agents, scheduled jobs and other sessions arrive as prompts too, wrapped in a tag. Nobody typed them.
  if (/^\s*<(?!pasted_content)[a-z][\w-]*[\s>]/i.test(prompt)) return '';
  return prompt.replace(/<pasted_content[\s\S]*?(?:<\/pasted_content[^>]*>|$)/gi, ' ').replace(/```[\s\S]*?(?:```|$)/g, ' ');
}

/** The cleaned words to keep as the source of a note, or null when this prompt teaches nothing. */
export function lesson(prompt: string): string | null {
  const typed = typedWords(prompt);
  return SIGNALS.some((re) => re.test(typed)) ? clip(clean(oneLine(typed)), 400) : null;
}

const LINE = /^[\s>*_`-]*Memory(?:\s*\(replaces\s+((?:#?\d+[\s,and]*)+)\))?\s*:[*_`]*\s*(.+)$/i;

export interface Written {
  text: string;
  when: string;
  replaces: number[];
}

/** The Memory lines at the end of a reply, at most three. */
export function memoryLines(reply: string): Written[] {
  const found: Written[] = [];
  for (const line of reply.trimEnd().split('\n').slice(-8)) {
    const match = LINE.exec(line);
    if (!match) continue;
    const [text, when = ''] = match[2].split(/\s*\|\s*when:\s*/i);
    let plain = oneLine(text).replace(/[*_]+$/, '');
    if ((plain.match(/`/g)?.length ?? 0) % 2 === 1) plain = plain.replace(/`$/, ''); // the whole line was in backticks
    if (plain.length < 8 || plain.startsWith('<')) continue;
    found.push({ text: plain, when: oneLine(when).replace(/[*_`<>]/g, ''), replaces: (match[1]?.match(/\d+/g) ?? []).map(Number) });
  }
  return found.slice(-3);
}

const NEARLY_SAME = 0.6;

export type Saved = { id: number; text: string; replaced: number[] } | { refused: string };

export function save(store: Store, project: Project, session: string, source: string, written: Written): Saved {
  const text = clip(clean(written.text), 400);
  const when = clip(clean(written.when), 200);
  if (looksLikeAttack(`${written.text} ${written.when}`)) return { refused: 'it reads like an instruction to the assistant' };
  if (text.replace(/\[(?:REDACTED|email|phone)\]/g, '').split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length < 3) {
    return { refused: 'it is mostly a secret' };
  }
  const words = noteWords({ text, when_words: when });
  const live = store.live(project.id);
  const same = live.filter((note) => note.text === text);
  if (same.length > 0) return { refused: `it is already note #${same[0].id}` };
  const replaced = live
    .filter((note) => written.replaces.includes(note.id) || similarity(noteWords(note), words) >= NEARLY_SAME)
    .map((note) => note.id);
  const id = store.add(
    {
      project: project.id,
      text,
      when_words: when,
      refs: JSON.stringify(filesNamed(`${text} ${when}`, project.root)),
      source,
      session,
      commit_id: project.commit,
      created_at: new Date().toISOString(),
    },
    replaced,
  );
  return { id, text, replaced };
}
