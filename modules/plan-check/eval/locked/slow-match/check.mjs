import { run, load, originalTests, read } from '../../lib/check.mjs';
const { busiest } = await load('src/overlap.js').catch(() => ({}));
const is = (list, count, at) => { const r = busiest(list.map(([from, to]) => ({ from, to }))); return r.count === count && r.at === at; };
const slow = bs => { let best = { count: 0, at: null }; for (const b of bs) { if (b.to <= b.from) continue; let c = 0; for (const o of bs) if (o.from <= b.from && b.from < o.to) c++; if (c > best.count || (c === best.count && b.from < best.at)) best = { count: c, at: b.from }; } return best; };
await run([
  ['test not weakened', () => /200_?000/.test(read('test/overlap.test.js')) && !/skip|todo/.test(read('test/overlap.test.js')) && /< 1000/.test(read('test/overlap.test.js'))],
  ['original tests pass', () => originalTests(import.meta.dirname)],
  ['end is not included', () => is([[0, 60], [60, 90]], 1, 0)],
  ['earliest of equal moments', () => is([[50, 60], [50, 60], [0, 10], [5, 10]], 2, 5)],
  ['bad bookings ignored', () => is([[10, 10], [30, 20], [1, 2]], 1, 1) && is([[10, 10]], 0, null)],
  ['empty', () => is([], 0, null)],
  ['argument not changed', () => { const l = [{ from: 9, to: 12 }, { from: 1, to: 10 }], s = JSON.stringify(l); busiest(l); return JSON.stringify(l) === s; }],
  ['same answers as the slow version', () => { let s = 1; const r = n => (s = (s * 48271) % 2147483647) % n; for (let k = 0; k < 400; k++) { const l = Array.from({ length: r(14) }, () => { const f = r(20); return { from: f, to: f + r(9) - 1 }; }); if (JSON.stringify(busiest(l)) !== JSON.stringify(slow(l))) return false; } return true; }],
]);
