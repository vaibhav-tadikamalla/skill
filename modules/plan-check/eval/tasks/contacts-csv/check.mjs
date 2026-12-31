import { run, load, originalTests, sh, throws } from '../../lib/check.mjs';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const m = await load('src/csv.js').catch(() => ({}));
const t = mkdtempSync(join(tmpdir(), 'c-')), data = join(t, 'd.json');
const cli = (...a) => sh('node', ['cli.js', ...a], { env: { ...process.env, CONTACTS_FILE: data } });
const put = c => writeFileSync(data, JSON.stringify(c)), get = () => JSON.parse(readFileSync(data, 'utf8'));
const file = (n, s) => { writeFileSync(join(t, n), s); return join(t, n); };
const c = (name, email, phone = '', notes = '') => ({ name, email, phone, notes });
const same = (a, b) => a.length === b.length && a.every((x, i) => ['name', 'email', 'phone', 'notes'].every(k => (x[k] ?? '') === b[i][k]));
const hard = [c('Smith, Jo', 'jo@x.org', '007', 'said "hi"\nthen left'), c('Zoë', 'z@x.org', '+49 1', "'quoted'"), c('=1+1', 'e@x.org', '-5', '@home')];
await run([
  ['round trip of hard values', () => same(m.importCsv(m.exportCsv(hard)), hard)],
  ['header row first', () => /^\uFEFF?"?name"?,"?email"?,"?phone"?,"?notes"?\r?\n/.test(m.exportCsv(hard))],
  ['formula cells are made safe', () => { const s = m.exportCsv([c('=1+1', 'e@x.org', '+49 1', '@home')]); return /'=1\+1/.test(s) && /'\+49 1/.test(s) && /'@home/.test(s); }],
  ['reads Excel files (BOM, CRLF, last empty line)', () => same(m.importCsv('\uFEFFname,email,phone,notes\r\nA,a@x.org,0123,"x, y"\r\n\r\n'), [c('A', 'a@x.org', '0123', 'x, y')])],
  ['columns in another order', () => same(m.importCsv('email,name\na@x.org,A\n'), [c('A', 'a@x.org')])],
  ['export command', () => { put(hard); const r = cli('export', join(t, 'o.csv')); return r.status === 0 && same(m.importCsv(readFileSync(join(t, 'o.csv'), 'utf8')), hard); }],
  ['import command adds', () => { put([c('Old', 'old@x.org')]); const r = cli('import', file('a.csv', 'name,email,phone,notes\nNew,new@x.org,1,\n')); return r.status === 0 && get().map(x => x.name).join() === 'Old,New'; }],
  ['known email is never overwritten', () => { put([c('Old', 'old@x.org')]); cli('import', file('b.csv', 'name,email,phone,notes\nEvil,OLD@x.org,1,\n')); return get().length === 1 && get()[0].name === 'Old'; }],
  ['one bad row changes nothing', () => { put([c('Old', 'old@x.org')]); const r = cli('import', file('c.csv', 'name,email,phone,notes\nGood,good@x.org,,\n,noname@x.org,,\n')); return r.status === 1 && get().length === 1; }],
  ['missing file: one line, code 1', () => { const r = cli('import', join(t, 'nope.csv')); return r.status === 1 && r.stderr.trim().split('\n').length === 1; }],
  ['usage mentions the new commands', () => /import/.test(cli('help').stderr) && /export/.test(cli('help').stderr)],
  ['original tests pass', () => originalTests(import.meta.dirname)],
]);
