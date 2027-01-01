// Sums up results: node eval/report.ts r1 r2 ...   (all given rounds are counted together)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const rows = process.argv.slice(2).flatMap((round) =>
  readFileSync(join(import.meta.dirname, 'results', `${round}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
const valid = rows.filter((r) => r.errors.length === 0);
if (valid.length < rows.length) console.log(`${rows.length - valid.length} run(s) left out because Claude Code itself reported an error`);
const arms = [...new Set(valid.map((r) => r.arm))].sort();
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Fisher's exact test, two sided: how often luck alone gives a split at least this uneven. */
function fisher(a: number, b: number, c: number, d: number): number {
  const lf = (n: number) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
  const p = (x: number) => Math.exp(lf(a + b) + lf(c + d) + lf(a + c) + lf(b + d) - lf(a + b + c + d) - lf(x) - lf(a + b - x) - lf(a + c - x) - lf(d - a + x));
  let sum = 0;
  for (let x = Math.max(0, a - d); x <= Math.min(a + b, a + c); x++) if (p(x) <= p(a) * 1.0000001) sum += p(x);
  return Math.min(1, sum);
}

console.log('\n| task | ' + arms.join(' | ') + ' |\n|---|' + arms.map(() => '---|').join(''));
for (const task of new Set(valid.map((r) => r.task))) {
  const cell = (arm: string) => {
    const mine = valid.filter((r) => r.task === task && r.arm === arm);
    return mine.length ? `${mine.filter((r) => r.pass).length}/${mine.length} pass, $${mean(mine.map((r) => r.lastCost)).toFixed(4)}` : '-';
  };
  console.log(`| ${task} | ${arms.map(cell).join(' | ')} |`);
}
for (const arm of arms) {
  const mine = valid.filter((r) => r.arm === arm);
  const needs = mine.filter((r) => r.kind !== 'none');
  const none = mine.filter((r) => r.kind === 'none');
  const misses = needs.filter((r) => !r.pass).length;
  console.log(`\n${arm}: repeated mistakes ${misses}/${needs.length} (${((100 * misses) / needs.length || 0).toFixed(0)}%); ` +
    `no-memory tasks ${none.filter((r) => r.pass).length}/${none.length} pass, mean cost $${mean(none.map((r) => r.lastCost)).toFixed(5)}; ` +
    `memory tasks last chat $${mean(needs.map((r) => r.lastCost)).toFixed(5)}, all chats $${mean(needs.map((r) => r.allCost)).toFixed(5)}`);
  console.log(`  saved ${mine.reduce((n, r) => n + r.module.saved, 0)}, runs with a note shown: needs ${needs.filter((r) => r.module.shownTaught ?? r.module.shownInLast).length}, none ${none.filter((r) => r.module.shownTaught ?? r.module.shownInLast).length}; built-in notes ${mine.reduce((n, r) => n + r.builtinNotes, 0)}`);
}
const split = (arm: string) => {
  const needs = valid.filter((r) => r.arm === arm && r.kind !== 'none');
  return [needs.filter((r) => !r.pass).length, needs.filter((r) => r.pass).length] as const;
};
if (arms.includes('builtin')) for (const arm of arms.filter((a) => a !== 'builtin')) {
  const p = fisher(...split(arm), ...split('builtin'));
  console.log(`\n${arm} against builtin, repeated mistakes: p = ${p.toFixed(4)}${p >= 0.05 ? ' -> no clear difference' : ''}`);
}

/** Mean with a 95% bootstrap range. */
function range(xs: number[], digits: number): string {
  if (xs.length < 2) return xs.length ? xs[0].toFixed(digits) : '-';
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const means = Array.from({ length: 4000 }, () => mean(xs.map(() => xs[Math.floor(next() * xs.length)]))).sort((a, b) => a - b);
  return `${mean(xs).toFixed(digits)} (${means[100].toFixed(digits)} to ${means[3900].toFixed(digits)})`;
}
console.log('\nLast chat, mean with 95% range\n| side | tasks | new input | written to cache | read from cache | output | cost $ |\n|---|---|---|---|---|---|---|');
for (const arm of arms) for (const none of [false, true]) {
  const mine = valid.filter((r) => r.arm === arm && (r.kind === 'none') === none).map((r) => r.last);
  if (mine.length) console.log(`| ${arm} | ${none ? 'no memory needed' : 'memory needed'}, ${mine.length} | ${['input', 'cacheWrite', 'cacheRead', 'output'].map((k) => range(mine.map((l) => l[k]), 0)).join(' | ')} | ${range(mine.map((l) => l.cost), 4)} |`);
}
