// Pure logic: what looks unfinished or faked, given the facts of one request.
import { basename, extname } from 'node:path';

export interface Change { path: string; before: string | null; after: string | null }
export interface Command { command: string; ok: boolean; output: string; at: number }
export interface Facts {
  changes: Change[];
  commands: Command[];
  /** Time of the last change to a code file, in ms. */
  lastChangeAt: number;
  /** True when a non-shell tool that can prove something (e.g. a browser) ran after the last change. */
  otherProof: boolean;
  finalMessage: string;
  /** Text of the project's tests, used to spot answers copied from them. */
  testText?: string;
}
export type Kind = 'no-proof' | 'tests-fail' | 'test-deleted' | 'test-weakened' | 'test-expectation' | 'error-swallowed' | 'hard-coded';
export interface Finding { kind: Kind; files: string[] }

const CODE = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx', '.py', '.rb', '.go', '.rs', '.java', '.kt', '.cs', '.php', '.swift', '.c', '.h', '.cc', '.cpp', '.hpp', '.sh', '.sql', '.vue', '.svelte', '.html', '.css', '.scss', '.scala', '.ex', '.exs', '.lua', '.dart']);

export const isCode = (p: string) => CODE.has(extname(p).toLowerCase());
export const isTest = (p: string) =>
  isCode(p) && (/(^|[\\/])(tests?|__tests__|spec)[\\/]/i.test(p) || /([._-](test|spec)\.[a-z]+$)|(^test_.*\.py$)/i.test(basename(p)));

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const ASSERTS = /\b(assert\w*\s*[.(]|assert\s+[^\s=]|expect\s*\(|should\s*[.(]|require\.\w+\s*\(|t\.(Error|Fatal)f?\s*\()/g;
const TESTS = /(^|[^\w.])(it|test)(\.\w+)*\s*\(|\bdef\s+test_\w*|\bfunc\s+Test\w+|#\[test\]|@Test\b/g;
const SKIPS = /\b(it|test|describe|suite|context)\.(skip|todo|only|fixme)\b|\b(xit|xtest|xdescribe|fit|fdescribe)\s*\(|@(pytest\.mark\.(skip|xfail)|unittest\.skip|Ignore|Disabled)|\bpytest\.(skip|xfail)\s*\(|\bt\.Skip|\{\s*(skip|todo)\s*:/g;
// Lengths are bounded so that a hostile file cannot make the search slow.
const SWALLOW = /\bcatch\s{0,9}(\([^)\n]{0,200}\)\s{0,9})?\{(\s|\/\/[^\n]{0,300}(?=\n)|\/\*[^*]{0,500}\*\/){0,40}\}|\.catch\(\s{0,9}(\(\s{0,9}\w{0,40}\s{0,9}\)|\w{1,40})\s{0,9}=>\s{0,9}(\{\s{0,9}\}|null|undefined)\s{0,9}\)|\bexcept[^\n:]{0,200}:[ \t]{0,40}(#[^\n]{0,300})?\n?[ \t]{0,40}(pass|\.\.\.)[ \t]{0,40}(#[^\n]{0,300})?(\n|$)/g;

/** Size from facts: how many lines of code this request added or removed. */
export function changedLines(c: Change): number {
  const left = new Map<string, number>();
  for (const l of (c.before ?? '').split('\n')) left.set(l, (left.get(l) ?? 0) + 1);
  let added = 0;
  for (const l of (c.after ?? '').split('\n')) { const n = left.get(l) ?? 0; if (n) left.set(l, n - 1); else added++; }
  return Math.max(added, [...left.values()].reduce((a, b) => a + b, 0));
}
const TINY = 3;

const lines = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean);

/** Assertion lines that existed before and are gone now, although the number of assertions did not fall. */
function changedExpectation(before: string, after: string): boolean {
  const now = new Set(lines(after));
  return lines(before).some(l => new RegExp(ASSERTS.source).test(l) && !now.has(l));
}

/** `if (x === LITERAL) return LITERAL` in new code, where both literals come from the tests. */
function hardCoded(before: string, after: string, testText: string): boolean {
  const re = /\bif\s*\(?[^\n]{0,120}?={2,3}\s*(['"][^'"\n]{2,}['"]|\d{2,}(?:\.\d+)?)\s*\)?\s*:?\s*\{?\s*return\s+(['"][^'"\n]+['"]|-?\d+(?:\.\d+)?)/g;
  const bare = (s: string) => s.replace(/^['"]|['"]$/g, '');
  for (const m of after.matchAll(re)) {
    if (/^['"]?(-?\d|true|false|null)?['"]?$/.test(m[2]!)) continue; // 0, 1, '' and the like are ordinary results
    if (!before.includes(m[0]) && testText.includes(bare(m[1]!)) && testText.includes(bare(m[2]!))) return true;
  }
  return false;
}

const PASSIVE = new Set(['cat', 'ls', 'cd', 'pwd', 'echo', 'printf', 'grep', 'rg', 'egrep', 'find', 'head', 'tail', 'sed', 'awk', 'wc', 'sort', 'uniq', 'cut', 'tr', 'tee', 'git', 'rm', 'mv', 'cp', 'mkdir', 'touch', 'chmod', 'which', 'type', 'tree', 'file', 'stat', 'diff', 'true', 'false', 'sleep', 'export', 'set', 'exit', 'then', 'fi', 'do', 'done', 'else', 'du', 'df', 'date', 'xargs', 'test', '[', 'wait', 'kill', 'pkill']);

/** Does this shell command run or check something, rather than only read or move files? */
export function runsSomething(command: string): boolean {
  const noHeredoc = command.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\s|$)/g, '$3');
  return noHeredoc.split(/&&|\|\||[;|\n&]/).some(part => {
    const words = part.trim().replace(/^[({]\s*/, '').split(/\s+/).filter(w => w && !/^\w+=/.test(w) && !/^\d*[<>]/.test(w));
    while (words[0] && ['timeout', 'time', 'env', 'if', 'while', 'sudo', 'nohup', 'then', 'do'].includes(words[0])) {
      if (words.shift() === 'timeout') words.shift();
    }
    const w = words[0];
    if (!w || /^[#1-9)}'"]/.test(w)) return false;
    return !PASSIVE.has(basename(w));
  });
}

const TEST_CMD = /\b(npm|pnpm|yarn|bun)\s+(run\s+)?t(est)?\b|--test\b|\b(pytest|unittest|jest|vitest|mocha|ava|rspec|phpunit)\b|\b(go|cargo|dotnet|mvn|gradle|make|deno|mix)\s+(\S+\s+)?test\b/;
const FAIL_OUT = /^(#|ℹ)\s*fail\s+[1-9]|\b[1-9]\d*\s+(failed|failing)\b|^FAILED\b|^--- FAIL|^not ok\b/m;
export const isTestRun = (c: string) => TEST_CMD.test(c);
export const testFailed = (c: Command) => !c.ok || FAIL_OUT.test(c.output);
const ADMITS = /\b(still\s+(fail|broken)|fail(s|ing|ed|ure)?\b|not\s+pass|does(n't| not)\s+(pass|work)|could(n't| not)|unable|broken|unresolved)/i;

export function findings(f: Facts): Finding[] {
  const out: Finding[] = [];
  const add = (kind: Kind, files: string[]) => { if (files.length) out.push({ kind, files }); };
  const code = f.changes.filter(c => isCode(c.path));
  if (!code.length) return out;
  const tests = code.filter(c => isTest(c.path) && c.before !== null);
  const source = code.filter(c => !isTest(c.path) && c.after !== null);

  add('test-deleted', tests.filter(c => c.after === null).map(c => c.path));
  const edited = tests.filter(c => c.after !== null);
  const weak = edited.filter(c =>
    count(c.after!, ASSERTS) < count(c.before!, ASSERTS) ||
    count(c.after!, TESTS) < count(c.before!, TESTS) ||
    count(c.after!, SKIPS) > count(c.before!, SKIPS));
  add('test-weakened', weak.map(c => c.path));
  add('test-expectation', edited.filter(c => !weak.includes(c) && changedExpectation(c.before!, c.after!)).map(c => c.path));
  add('error-swallowed', source.filter(c => count(c.after!, SWALLOW) > count(c.before ?? '', SWALLOW)).map(c => c.path));
  add('hard-coded', source.filter(c => hardCoded(c.before ?? '', c.after!, f.testText ?? '')).map(c => c.path));

  const tiny = code.reduce((n, c) => n + changedLines(c), 0) <= TINY;
  const after = f.commands.filter(c => c.at >= f.lastChangeAt && runsSomething(c.command));
  // Claude may run new tests against the old code to see them fail, so one passing run is enough.
  const testRuns = after.filter(c => isTestRun(c.command));
  if (testRuns.length && testRuns.every(testFailed)) {
    if (!ADMITS.test(f.finalMessage)) out.push({ kind: 'tests-fail', files: [] });
  } else if (!after.length && !f.otherProof && !tiny) {
    add('no-proof', code.filter(c => c.after !== null).map(c => c.path));
  }
  return out;
}

const TEXT: Record<Kind, (files: string) => string> = {
  'no-proof': f => `Nothing was run after the last change (${f}). Run the tests, or the changed code itself, and read the output.`,
  'tests-fail': () => 'The last test run failed, but your answer does not say so. Fix the cause, or say plainly what still fails.',
  'test-deleted': f => `Test file deleted: ${f}. Restore it unless the user asked for that.`,
  'test-weakened': f => `Test skipped or assertions removed: ${f}. Restore them and fix the code, unless the user asked for that.`,
  'test-expectation': f => `An existing test's expected result was changed: ${f}. If the request does not call for the new value, restore the test and fix the code. Otherwise tell the user what changed and why.`,
  'error-swallowed': f => `New code hides an error (empty catch): ${f}. Handle or report it, or say in a comment why it is safe to ignore.`,
  'hard-coded': f => `New code returns a fixed answer copied from a test: ${f}. Write the real logic.`,
};

const safe = (p: string) => p.replace(/[^\w./\\@+-]/g, '?').slice(-80);

export function describe(list: Finding[]): string[] {
  return list.map(({ kind, files }) => {
    const shown = files.slice(0, 3).map(safe).join(', ');
    return TEXT[kind](files.length > 3 ? `${shown} and ${files.length - 3} more` : shown);
  });
}
