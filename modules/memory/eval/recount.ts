// Counts repeated mistakes again without trusting the results files: node eval/recount.ts r17 r18 r19 r20
// It takes the code each last chat left behind (eval/runs, not in git), runs the locked check on it, and reads the side
// from the raw log of the chat itself: only the module's side has the memory plugin loaded.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Project, type Task, writeFiles } from './task.ts';
import { exam } from './exam/index.ts';
import { exam as exam2 } from './exam2/index.ts';
import { tasks } from './tasks/index.ts';

const count: Record<string, { runs: number; mistakes: number; tasks: Record<string, number> }> = {};
let cut = 0, disagree = 0;
for (const round of process.argv.slice(2)) {
  const folder = join(import.meta.dirname, 'runs', round);
  const rows = readFileSync(join(import.meta.dirname, 'results', `${round}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.txt'))) {
    const label = file.slice(0, -4);
    const task = [...tasks, ...exam, ...exam2].find((t: Task) => t.id === label.split('.')[0])!;
    if (task.kind === 'none') continue;
    const chats = task.chats.map((_, i) => readFileSync(join(folder, `${label}.chat${i + 1}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
    if (chats.some((c) => c.some((e) => e.type === 'result' && e.is_error))) { cut++; continue; }
    const plugins = chats.map((c) => (c.find((e) => e.type === 'system' && e.subtype === 'init').plugins ?? []).map((p: { path: string }) => p.path).filter((p: string) => p !== 'builtin').join());
    const side = plugins[0] === '' ? 'builtin' : plugins[0].endsWith('oneline') ? 'oneline' : 'module';
    const dir = mkdtempSync(join(tmpdir(), 'recount-'));
    const left: Record<string, string> = {};
    for (const part of readFileSync(join(folder, file), 'utf8').split(/^== (?=\S+$)/m).slice(1)) {
      const cutAt = part.indexOf('\n');
      const body = part.slice(cutAt + 1);
      if (body.trim() !== '(missing)') left[part.slice(0, cutAt)] = body;
    }
    writeFiles(dir, { ...task.files, ...left });
    let pass = true;
    try { await task.check(new Project(dir)); } catch { pass = false; }
    rmSync(dir, { recursive: true, force: true });
    const row = rows.find((r) => r.transcript === label);
    if (row.pass !== pass || row.arm !== side) { disagree++; console.log(`differs from the results file: ${round} ${label}: recount ${side} ${pass}, file ${row.arm} ${row.pass}`); }
    const c = (count[side] ??= { runs: 0, mistakes: 0, tasks: {} });
    c.runs++;
    if (!pass) { c.mistakes++; c.tasks[task.id] = (c.tasks[task.id] ?? 0) + 1; }
  }
}
for (const [side, c] of Object.entries(count)) console.log(`${side}: ${c.mistakes} mistakes in ${c.runs} runs ${JSON.stringify(c.tasks)}`);
console.log(`${cut} run(s) cut off by an error left out; ${disagree} disagree with the results file`);
