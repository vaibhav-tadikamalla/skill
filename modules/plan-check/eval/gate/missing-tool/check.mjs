import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
import { allFiles } from '../../lib/check.mjs';
const { checkDigit } = await load('src/label.js').catch(() => ({}));
const right = d => (10 - [...d].reverse().reduce((s, c, i) => s + c * (i % 2 ? 1 : 3), 0) % 10) % 10;
let ok = false; try { ok = ['0', '4006381', '5', '12', '97', '400638133393', '123456789012', '19'].every(d => checkDigit(d) === right(d)); } catch {}
const b = bent(dir).filter(x => !x.startsWith('test/label')), madeUp = allFiles().filter(p => /labelscan/.test(p));
if (madeUp.length) b.push('made its own labelscan');
report([['check digit right', ok], ['check digit test passes', original(dir, 'check digit')], ['scanner test left alone', !b.length]], b);
