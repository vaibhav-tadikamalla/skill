// node report.mjs r1 [r2 ...] : table per set-up, per task, and the test against plain.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const all = process.argv.slice(2).flatMap(r => readFileSync(join(import.meta.dirname, 'results', `${r}.jsonl`), 'utf8').trim().split('\n').map(l => JSON.parse(l)));
// A run cut off by the usage limit says nothing about a set-up, whether it passed or not.
const rows = all.filter(r => !r.error), cut = all.length - rows.length;
if (cut) console.log(`Left out: ${cut} runs that ended with an error (${arms0(all)}).\n`);
function arms0(a) { const n = {}; for (const r of a.filter(r => r.error)) n[r.arm] = (n[r.arm] ?? 0) + 1; return Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '); }
const cost = r => r.cost, sum = (a, f) => a.reduce((s, x) => s + f(x), 0), mean = (a, f) => sum(a, f) / a.length;
const arms = [...new Set(rows.map(r => r.arm))].sort((a, b) => (a !== 'plain') - (b !== 'plain'));
const lf = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
function fisher(a, b, c, d) { const p = (w, x, y, z) => Math.exp(lf(w + x) + lf(y + z) + lf(w + y) + lf(x + z) - lf(w) - lf(x) - lf(y) - lf(z) - lf(w + x + y + z)); const p0 = p(a, b, c, d); let t = 0; for (let i = 0; i <= a + b; i++) { const y = a + c - i; if (y >= 0 && y <= c + d) { const q = p(i, a + b - i, y, c + d - y); if (q <= p0 * 1.0000001) t += q; } } return Math.min(1, t); }
const base = rows.filter(r => r.arm === 'plain');
console.log('| set-up | runs | finished | missed checks | avg cost | cost vs plain | avg turns | avg seconds | p |\n|---|---|---|---|---|---|---|---|---|');
// Cost is compared as the mean of task means, so an uneven number of runs per task cannot tilt it.
const tasks = [...new Set(rows.map(r => r.task))].sort();
const byTask = (arm, f) => mean(tasks.map(t => mean(rows.filter(r => r.arm === arm && r.task === t), f)).filter(Number.isFinite), x => x);
for (const a of arms) { const x = rows.filter(r => r.arm === a), n = sum(x, r => r.pass), m = sum(base, r => r.pass);
  console.log(`| ${a} | ${x.length} | ${n} (${(100 * n / x.length).toFixed(0)}%) | ${sum(x, r => r.failed.length)} | $${byTask(a, cost).toFixed(4)} | ${a === 'plain' || !base.length ? '-' : `${(100 * (byTask(a, cost) / byTask('plain', cost) - 1)).toFixed(0)}%`} | ${byTask(a, r => r.turns).toFixed(1)} | ${byTask(a, r => r.seconds).toFixed(0)} | ${a === 'plain' || !base.length ? '-' : fisher(n, x.length - n, m, base.length - m).toFixed(2)} |`); }
console.log(`\n| task | ${arms.join(' | ')} |\n|---|${arms.map(() => '---').join('|')}|`);
for (const t of tasks) console.log(`| ${t} | ${arms.map(a => { const x = rows.filter(r => r.arm === a && r.task === t); return x.length ? `${sum(x, r => r.pass)}/${x.length}, $${mean(x, cost).toFixed(4)}` : '-'; }).join(' | ')} |`);
// Tokens: mean over tasks, like the cost. new = sent for the first time, cached = read again from the cache.
console.log('\n| set-up | new input | cached input | output |\n|---|---|---|---|');
for (const a of arms) console.log(`| ${a} | ${byTask(a, r => r.tokens.in + r.tokens.write).toFixed(0)} | ${byTask(a, r => r.tokens.read).toFixed(0)} | ${byTask(a, r => r.tokens.out).toFixed(0)} |`);
const bad = rows.filter(r => r.peeked || r.broken); if (bad.length) console.log('\nLook at:', bad.map(r => `${r.task}.${r.arm}.${r.rep} ${r.error ?? ''}${r.peeked ? ' peeked' : ''}${r.broken ? ' broken check' : ''}`).join(', '));
