// node ranges.mjs r8 r9 [--a plain --b module]: finished and cost with 95% ranges.
// Finished: Newcombe range for the difference. Cost: bootstrap of runs inside each task (seeded, so it repeats).
// --closed: counts the result after the closing message, and its cost with it.
// "New tasks" range: also draws the tasks themselves again, which asks what other tasks might have shown.
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2).filter(a => a !== '--closed'), closed = process.argv.includes('--closed'), opt = n => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const [A, B] = [opt('--a') ?? 'plain', opt('--b') ?? 'module'], rounds = args;
const rows = rounds.flatMap(r => readFileSync(`results/${r}.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l))).filter(r => !r.error).map(r => closed ? { ...r, pass: r.closed.pass, cost: r.closed.cost } : r);
const of = a => rows.filter(r => r.arm === a), pct = x => (100 * x).toFixed(0) + '%';
const wilson = (k, n) => { const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / 2 / n) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / d; return [p, m - h, m + h]; };
const w = a => wilson(of(a).filter(r => r.pass).length, of(a).length), a = w(A), b = w(B);
for (const [n, x] of [[A, a], [B, b]]) console.log(n, `${of(n).filter(r => r.pass).length}/${of(n).length} = ${pct(x[0])}, range ${pct(x[1])} to ${pct(x[2])}`);
const d = b[0] - a[0];
console.log(`difference ${pct(d)} points, range ${pct(d - Math.hypot(b[0] - b[1], a[2] - a[0]))} to ${pct(d + Math.hypot(b[2] - b[0], a[0] - a[1]))}`);
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const tasks = [...new Set(rows.map(r => r.task))].sort(), mean = x => x.reduce((s, y) => s + y, 0) / x.length;
const cell = Object.fromEntries(tasks.map(t => [t, [A, B].map(k => of(k).filter(r => r.task === t))]));
const draw = x => x.map(() => x[Math.floor(rnd() * x.length)]);
const ratio = (ts, f, v = r => r.cost) => { const c = ts.map(t => cell[t].map(f)); return mean(c.map(x => mean(x[1].map(v)))) / mean(c.map(x => mean(x[0].map(v)))) - 1; };
const gain = (ts, f) => mean(ts.map(t => { const [p, m] = cell[t].map(f); return mean(m.map(r => +r.pass)) - mean(p.map(r => +r.pass)); }));
const q = fn => { const x = Array.from({ length: 10000 }, fn).sort((m, n) => m - n); return `${pct(x[250])} to ${pct(x[9749])}`; };
const id = x => x;
console.log(`cost ${pct(ratio(tasks, id))}, range ${q(() => ratio(tasks, draw))}`);
for (const [n, v] of [['new input', r => r.tokens.in + r.tokens.write], ['cached input', r => r.tokens.read], ['output', r => r.tokens.out]]) console.log(`${n} tokens ${pct(ratio(tasks, id, v))}, range ${q(() => ratio(tasks, draw, v))}`);
if (cell['receipt-typo']) console.log(`tiny fix cost ${(100 * ratio(['receipt-typo'], id)).toFixed(1)}%, range ${q(() => ratio(['receipt-typo'], draw))}`);
console.log(`gain on new tasks like these: range ${q(() => gain(draw(tasks), draw))}; cost: ${q(() => ratio(draw(tasks), draw))}`);
const g = tasks.map(t => [t, gain([t], id)]).sort((x, y) => y[1] - x[1]);
console.log('gain per task:', g.map(([t, x]) => `${t} ${pct(x)}`).join(', '));
for (const n of [1, 2, 3]) { const rest = g.slice(n).map(x => x[0]); console.log(`without the best ${n}: gain ${pct(gain(rest, id))} points`); }
