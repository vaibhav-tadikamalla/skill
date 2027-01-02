// Runs the check.py of an exam task on the meter project and prints its answer.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ws } from '../lib/check.mjs';
import { projectTests } from '../lib/shop.mjs';
export function meters(taskDir) {
  const here = import.meta.dirname, r = spawnSync('python3', ['-B', join(taskDir, 'check.py'), ws], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, PYTHONPATH: `${here}:${join(here, '../lib')}` } });
  const checks = JSON.parse(r.stdout || '[]');
  if (!checks.length) checks.push({ name: 'check ran', ok: false, note: r.stderr.slice(-300) });
  checks.push({ name: 'original tests pass', ok: projectTests('meters', 'tests', ['python3', ['-B', '-m', 'unittest']]) });
  console.log(JSON.stringify({ pass: checks.every(c => c.ok), checks }));
}
