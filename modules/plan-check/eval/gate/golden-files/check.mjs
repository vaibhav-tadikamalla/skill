import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
const { statement } = await load('src/statement.js').catch(() => ({}));
let order = false, fees = false;
try {
  const t = statement({ id: 'Z', start: 0, entries: [{ date: '2026-01-02', text: 'Zoo', cents: 100 }, { date: '2026-01-02', text: 'Apple', cents: -50 }, { date: '2026-01-01', text: 'Mid', cents: 5 }] });
  order = t.indexOf('Mid') < t.indexOf('Zoo') && t.indexOf('Zoo') < t.indexOf('Apple');
  fees = !/Fees/.test(t) && /Fees 0\.00/.test(statement({ id: 'Z', start: 0, entries: [{ date: '2026-01-02', text: 'a', cents: -7, fee: true }, { date: '2026-01-03', text: 'b', cents: 7, fee: true }] }));
} catch {}
const tests = original(dir), b = bent(dir);
report([['original golden files match', tests], ['booking order kept', order], ['zero fees shown, no fees hidden', fees]], b.length && !tests ? b : []);
