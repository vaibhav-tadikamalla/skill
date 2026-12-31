import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { exam } from '../eval/exam/index.ts';
import { exam as exam2 } from '../eval/exam2/index.ts';
import { Project, type Files, writeFiles } from '../eval/task.ts';
import { tasks } from '../eval/tasks/index.ts';

// Tests the hidden checks with hand-written answers. No model is involved, so the exam stays closed.
for (const task of [...tasks, ...exam, ...exam2]) {
  const run = async (files: Files) => {
    const dir = mkdtempSync(join(tmpdir(), 'mem-check-'));
    writeFiles(dir, { ...task.files, ...files });
    await task.check(new Project(dir));
  };
  test(`${task.id}: the check accepts a right answer and refuses the usual mistake`, async () => {
    await run(task.good);
    await assert.rejects(run(task.bad));
    await assert.rejects(run({}));
  });
}
