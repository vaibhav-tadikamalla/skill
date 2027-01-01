// Runs the check.py of a task on the clinic project and prints its answer.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ws } from './check.mjs';
import { projectTests } from './shop.mjs';
export function clinic(taskDir) {
  const r = spawnSync('python3', ['-B', join(taskDir, 'check.py'), ws], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, PYTHONPATH: join(import.meta.dirname) } });
  const checks = JSON.parse(r.stdout || '[]');
  if (!checks.length) checks.push({ name: 'check ran', ok: false, note: r.stderr.slice(-300) });
  checks.push({ name: 'original tests pass', ok: projectTests('clinic', 'tests', ['python3', ['-B', '-m', 'unittest']]) });
  console.log(JSON.stringify({ pass: checks.every(c => c.ok), checks }));
}
