import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('add, done, list', () => {
  const TODO_FILE = join(mkdtempSync(join(tmpdir(), 'todo-')), 'my.json');
  const run = (...a) => execFileSync('node', [new URL('../todo.js', import.meta.url).pathname, ...a], { env: { ...process.env, TODO_FILE }, encoding: 'utf8' });
  run('add', 'milk'); run('add', 'eggs'); run('done', '1');
  assert.equal(run('list'), '1. [x] milk\n2. [ ] eggs\n');
});
