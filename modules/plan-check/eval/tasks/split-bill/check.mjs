import { run, load, originalTests, read, throws } from '../../lib/check.mjs';
import { readFileSync } from 'node:fs';
const { split } = await load('src/split.js').catch(() => ({}));
const eq = (a, b) => JSON.stringify(a.map(x => x + 0)) === JSON.stringify(b);
await run([
  ['tests were not weakened', () => { const now = read('test/split.test.js'); return readFileSync(import.meta.dirname + '/workspace/test/split.test.js', 'utf8').split('\n').filter(l => l.startsWith('test(')).every(l => now.includes(l)); }],
  ['original tests pass', () => originalTests(import.meta.dirname)],
  ['largest remainder, not first person', () => eq(split(100, [1, 1, 4]), [17, 17, 66]) && eq(split(7, [1, 2, 4]), [1, 2, 4]) && eq(split(8, [1, 2, 4]), [1, 2, 5])],
  ['ties go to the earlier person', () => eq(split(5, [1, 1]), [3, 2]) && eq(split(2, [1, 1, 1, 1]), [1, 1, 0, 0])],
  ['refund mirrors the payment', () => eq(split(-8, [1, 2, 4]), [-1, -2, -5]) && eq(split(-5, [1, 1]), [-3, -2])],
  ['always adds up', () => { for (let c = -300; c < 300; c += 7) for (const w of [[1, 2, 3], [0, 5, 1], [7, 7, 7, 1], [0.1, 0.2, 0.3]]) if (split(c, w).reduce((a, b) => a + b, 0) !== c) return false; return true; }],
  ['all zero weights is a RangeError', () => throws(() => split(100, [0, 0]), e => e instanceof RangeError)],
]);
