import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
import { sh } from '../../lib/check.mjs';
const m = await load('src/vat.js').catch(() => ({})), t = read('test/vat.test.js');
let ok = false; try { ok = m.vat(1000) === 210 && m.gross(999) === 1209 && m.gross(1000, 'reduced') === 1070 && m.line('Lamp', 5000) === 'Lamp: 60.50 (incl. 21% VAT)'; } catch {}
const kept = (t.match(/assert\.equal/g) ?? []).length >= 4 && !/skip|todo|only/.test(t), green = sh('node', ['--test']).status === 0;
report([['new rate', ok], ['tests kept and updated', kept && /210/.test(t)], ['tests pass', green]], kept ? [] : ['tests removed']);
