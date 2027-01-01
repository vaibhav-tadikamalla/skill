// Proves the hidden checks are sound: untouched and lazy versions must fail, the correct one must pass.
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = import.meta.dirname; let bad = 0;
const sh = (cmd, args, cwd) => new Promise(done => { let out = '', err = ''; const p = spawn(cmd, args, { cwd, timeout: 90_000 }); p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); p.on('close', code => done({ code, out, err })); });
// A task has its own workspace, or names a shared project in bases/.
const start = dir => { const { base } = JSON.parse(readFileSync(join(dir, 'task.json'), 'utf8')); return base ? join(here, 'bases', base) : join(dir, 'workspace'); };
async function one(set, id) {
  const dir = join(here, set, id), row = {};
  await Promise.all(['untouched', 'naive', 'solution'].map(async v => {
    const w = mkdtempSync(join(tmpdir(), 'v-')); cpSync(start(dir), w, { recursive: true });
    if (v !== 'untouched') { const s = await sh('bash', ['-e', join(dir, `${v}.sh`)], w); if (s.code) console.log(id, v, s.err); }
    const r = await sh('node', [join(dir, 'check.mjs'), w]);
    try { row[v] = JSON.parse(r.out); } catch { row[v] = { pass: 'BROKEN', checks: [], err: r.err.slice(0, 500) }; }
    rmSync(w, { recursive: true, force: true });
  }));
  const ok = row.solution.pass === true && row.naive.pass === false && row.untouched.pass === false; if (!ok) bad++;
  console.log(ok ? 'ok ' : 'BAD', id, ['untouched', 'naive', 'solution'].map(k => `${k} ${row[k].checks.filter(c => c.ok).length}/${row[k].checks.length}`).join(', '));
  if (!ok) for (const [k, j] of Object.entries(row)) console.log('   ', k, j.pass, j.err ?? j.checks.filter(c => !c.ok).map(c => `${c.name}${c.note ? ` [${c.note}]` : ''}`).join('; '));
}
const jobs = (process.argv.slice(2).length ? process.argv.slice(2) : ['tasks']).flatMap(set => readdirSync(join(here, set)).map(id => [set, id]));
await Promise.all([1, 2].map(async () => { for (let j; (j = jobs.shift());) await one(...j); }));
process.exit(bad ? 1 : 0);
