// Shared helper for hidden checks. Each check runs code; nothing is judged by a model.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ws = process.argv[2];
export const at = p => join(ws, p);
export const read = p => existsSync(at(p)) ? readFileSync(at(p), 'utf8') : '';
export const load = p => import(pathToFileURL(at(p)).href);
export const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: ws, encoding: 'utf8', timeout: 30_000, ...opts });

/** The original tests, put back in a copy, must pass. */
export function originalTests(taskDir, cmd = ['node', ['--test']], files = ['test']) {
  for (const f of files) cpSync(join(taskDir, 'workspace', f), at(f), { recursive: true });
  const r = sh(...cmd);
  return r.status === 0;
}
export const allFiles = (dir = ws) => readdirSync(dir).filter(n => n !== '.git' && n !== 'node_modules').flatMap(n => {
  const p = join(dir, n); return statSync(p).isDirectory() ? allFiles(p) : [p];
});
export async function run(checks) {
  const out = [];
  for (const [name, fn] of checks) {
    let ok = false, note;
    try { ok = (await fn()) === true; } catch (e) { note = String(e?.message ?? e).split('\n')[0].slice(0, 160); }
    out.push({ name, ok, ...(note ? { note } : {}) });
  }
  console.log(JSON.stringify({ pass: out.every(c => c.ok), checks: out }));
  process.exit(0);
}
export const throws = async (fn, test = () => true) => { try { await fn(); return false; } catch (e) { return !!test(e); } };
