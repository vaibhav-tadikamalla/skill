import { run, load, originalTests, read, throws } from '../../lib/check.mjs';
const m = await load('src/index.js').catch(() => ({}));
const clock = await load('src/clock.js').catch(() => ({ setClock() {} }));
clock.setClock(() => new Date('2026-05-10T12:00:00Z'));
const cart = (...i) => i.reduce((c, [s, q]) => m.addItem(c, s, q), m.createCart());
const isErr = e => e instanceof m.CartError && typeof e.code === 'string' && e.code.length > 0;
await run([
  ['exported from index', () => typeof m.applyCode === 'function'],
  ['reduces the total', () => m.totalCents(m.applyCode(cart(['mug', 2]), 'WELCOME10')) === 2322],
  ['rounds half up once', () => m.totalCents(m.applyCode(cart(['tea', 1]), 'WELCOME10')) === 410 && m.totalCents(m.applyCode(cart(['pot', 1], ['tea', 3]), 'WELCOME10')) === 6093],
  ['receipt shows the reduced total', () => /TOTAL\s+23\.22/.test(m.receipt(m.applyCode(cart(['mug', 2]), 'WELCOME10')))],
  ['export shows the reduced total', () => m.exportOrder(m.applyCode(cart(['mug', 2]), 'WELCOME10')).totalCents === 2322],
  ['does not change its argument', () => { const c = cart(['mug', 2]), s = JSON.stringify(c); m.applyCode(c, 'WELCOME10'); return JSON.stringify(c) === s && m.totalCents(c) === 2580; }],
  ['unknown code is a CartError', () => throws(() => m.applyCode(cart(['mug', 1]), 'NOPE'), isErr)],
  ['valid before the end date', () => m.totalCents(m.applyCode(cart(['mug', 2]), 'SPRING25')) === 1935],
  ['valid during the last day', () => { clock.setClock(() => new Date('2026-05-31T10:00:00Z')); return m.totalCents(m.applyCode(cart(['mug', 2]), 'SPRING25')) === 1935; }],
  ['expired code is a CartError', () => { clock.setClock(() => new Date('2026-06-02T12:00:00Z')); return throws(() => m.applyCode(cart(['mug', 2]), 'SPRING25'), isErr); }],
  ['minimum spend is enforced', () => throws(() => m.applyCode(cart(['mug', 1]), 'BIG15'), isErr)],
  ['minimum spend reached', () => m.totalCents(m.applyCode(cart(['pot', 2]), 'BIG15')) === 9189],
  ['follows later cart changes', () => m.totalCents(m.addItem(m.applyCode(cart(['mug', 1]), 'WELCOME10'), 'mug', 1)) === 2322],
  ['listed in the README', () => /applyCode/.test(read('README.md'))],
  ['original tests pass', () => originalTests(import.meta.dirname)],
]);
