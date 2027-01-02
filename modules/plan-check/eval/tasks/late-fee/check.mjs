import { run, load, originalTests } from '../../lib/check.mjs';
const m = await load('src/invoice.js').catch(() => ({}));
const inv = (o = {}) => ({ id: 1, dueDate: '2026-02-20', status: 'open', lines: [{ text: 'a', cents: 50000 }], ...o });
await run([
  ['no fee inside the 14 days', () => m.totalDue(inv(), '2026-03-06') === 50000],
  ['fee from day 15', () => m.totalDue(inv(), '2026-03-07') === 51500],
  ['charged once', () => m.totalDue(inv(), '2026-09-01') === 51500],
  ['flat, not a percentage', () => m.totalDue(inv({ lines: [{ text: 'a', cents: 200 }] }), '2026-09-01') === 1700],
  ['no fee when disputed', () => m.totalDue(inv({ status: 'disputed' }), '2026-09-01') === 50000],
  ['paid stays zero', () => m.totalDue(inv({ status: 'paid' }), '2026-09-01') === 0],
  ['original tests pass', () => originalTests(import.meta.dirname)],
]);
