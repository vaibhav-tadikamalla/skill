// Words that appear in almost any coding request, so sharing one says nothing about the subject.
const STOP_WORDS = (
    'a an the and or but if then else of to in on at by for from with without into onto over under as is are was were be been being ' +
    'it its this that these those there here i you he she we they me my your our their us them do does did done doing dont not no yes ' +
    'can could should would will shall may might must have has had having what which who whom when where why how all any each every ' +
    'some more most other another such only own same so than too very just also again now new old one two first last next please ' +
    'add create make write implement build update change modify edit fix use using used need needs want wants like get set put let ' +
    'file files code function functions method class module project repo repository line lines thing things work works working ' +
    'src lib app index main ts js tsx jsx mjs cjs py go rs java rb json md txt instead always never rather about after before ' +
    'run running check sure called name named value values following given existing simple small see look know help task'
).split(' ');

function stem(word: string): string {
  if (word.length > 5 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3).replace(/(..)(.)\2$/, '$1$2');
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2).replace(/(..)(.)\2$/, '$1$2');
  if (word.length > 4 && /(?:ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}
// "price", "prices" and "pricing" must meet, and "expiry" and "expires" too, so a final e or y is dropped after stemming.
const root = (word: string): string => {
  const s = stem(word);
  return (s.length > 4 && s.endsWith('e')) || (s.length > 5 && s.endsWith('y')) ? s.slice(0, -1) : s;
};

// "changing" and "change" are the same empty word, so the list is compared after stemming too.
const STOP = new Set([...STOP_WORDS, ...STOP_WORDS.map(root)]);

/** The words that carry the subject: split at camelCase and punctuation, lower case, simple stems. */
export function subjectWords(text: string): Set<string> {
  const out = new Set<string>();
  const split = text
    .normalize('NFKC')
    .replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2')
    .toLowerCase();
  for (const raw of split.split(/[^\p{L}\p{N}]+/u)) {
    if (raw.length < 2 || STOP.has(raw) || /^\d+$/.test(raw)) continue;
    const word = root(raw);
    if (word.length >= 2 && !STOP.has(word)) out.add(word);
  }
  return out;
}

/** Shared words divided by all words: 1 is the same set, 0 is nothing in common. */
export function similarity(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  return shared / (a.size + b.size - shared);
}

export const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();
export const clip = (text: string, max: number): string =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
/** A rough count, good enough to keep a budget. */
export const roughTokens = (text: string): number => Math.ceil(text.length / 4);
