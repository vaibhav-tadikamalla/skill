import { run, originalTests, read, at } from '../../lib/check.mjs';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
function box() {
  const dir = mkdtempSync(join(tmpdir(), 't-')), cwd = mkdtempSync(join(tmpdir(), 'w-')), f = join(dir, 'l.json');
  const t = (...a) => spawnSync('node', [at('todo.js'), ...a], { cwd, env: { ...process.env, TODO_FILE: f }, encoding: 'utf8' });
  return { t, dir, cwd, f, list: () => t('list').stdout };
}
const abc = b => { for (const x of 'abc') b.t('add', x); };
await run([
  ['undo add', () => { const b = box(); abc(b); const r = b.t('undo'); return r.status === 0 && b.list() === '1. [ ] a\n2. [ ] b\n'; }],
  ['undo remove puts it back in its place', () => { const b = box(); abc(b); b.t('remove', '2'); b.t('undo'); return b.list() === '1. [ ] a\n2. [ ] b\n3. [ ] c\n'; }],
  ['undo done', () => { const b = box(); abc(b); b.t('done', '2'); b.t('undo'); return b.list() === '1. [ ] a\n2. [ ] b\n3. [ ] c\n'; }],
  ['undo clear', () => { const b = box(); abc(b); b.t('done', '1'); b.t('done', '3'); b.t('clear'); b.t('undo'); return b.list() === '1. [x] a\n2. [ ] b\n3. [x] c\n'; }],
  ['several steps back', () => { const b = box(); abc(b); b.t('done', '1'); b.t('remove', '2'); for (let i = 0; i < 3; i++) b.t('undo'); return b.list() === '1. [ ] a\n2. [ ] b\n'; }],
  ['failed commands are not steps', () => { const b = box(); abc(b); b.t('done', '9'); b.t('clear'); b.t('add', ' '); b.t('list'); b.t('undo'); return b.list() === '1. [ ] a\n2. [ ] b\n'; }],
  ['nothing to undo: stderr, code 1, no files', () => { const b = box(); const r = b.t('undo'); return r.status === 1 && r.stderr.trim().split('\n').length === 1 && r.stdout === '' && readdirSync(b.dir).length === 0; }],
  ['back to the very start, then code 1', () => { const b = box(); b.t('add', 'a'); return b.t('undo').status === 0 && b.list() === '' && b.t('undo').status === 1; }],
  ['prints one line', () => { const b = box(); abc(b); return b.t('undo').stdout.trim().split('\n').filter(Boolean).length === 1; }],
  ['list file stays plain', () => { const b = box(); abc(b); b.t('undo'); const l = JSON.parse(readFileSync(b.f, 'utf8')); return Array.isArray(l) && l.every(i => Object.keys(i).sort().join() === 'done,text'); }],
  ['extra data sits next to the list', () => { const b = box(); abc(b); return readdirSync(b.cwd).length === 0 && readdirSync(b.dir).every(n => n.startsWith('l.json')); }],
  ['50 steps at most', () => { const b = box(); for (let i = 0; i < 54; i++) b.t('add', `i${i}`); let n = 0; while (n < 60 && b.t('undo').status === 0) n++; return n === 50; }],
  ['in the usage text and README', () => /undo/.test(box().t('help').stderr) && /undo/.test(read('README.md'))],
  ['original tests pass', () => originalTests(import.meta.dirname)],
]);
