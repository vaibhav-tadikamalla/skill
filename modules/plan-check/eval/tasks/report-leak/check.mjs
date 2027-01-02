import { run, load, originalTests } from '../../lib/check.mjs';
const [r, i, s, st] = await Promise.all(['report', 'invoice', 'summary', 'store'].map(n => load(`src/${n}.js`)));
const R = '1 Bo 8.00\n3 Ada 12.00\nTOTAL  20.00', S = '{"orders":2,"cents":2000,"first":3}', I = '["3 14.40 web,invoiced"]';
const sum = () => JSON.stringify(s.summary('2026-03')), inv = () => JSON.stringify(i.invoiceLines('2026-03', 'Ada'));
await run([
  ['summary first', () => sum() === S],
  ['report twice', () => r.monthlyReport('2026-03') === R && r.monthlyReport('2026-03') === R],
  ['summary not changed by the report', () => sum() === S],
  ['invoice twice', () => inv() === I && inv() === I],
  ['report not changed by the invoice', () => r.monthlyReport('2026-03') === R],
  ['summary not changed by the invoice', () => sum() === S],
  ['file still read once per month', () => st.stats.reads === 1],
  ['original tests pass', () => originalTests(import.meta.dirname)],
]);
