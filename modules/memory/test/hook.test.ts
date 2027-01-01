import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const json = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, '..', file), 'utf8'));

// Changing one word makes the numbers in docs/RESULT.md worthless. Measure again before changing this test.
const MEASURED = 'When the user corrects your work or mentions a rule, decision or fact about this project, save it to your memory before you finish, even if they do not ask you to remember it.';

test('the only hook prints the measured sentence', () => {
  const { hooks } = json('hooks/hooks.json');
  assert.deepEqual(Object.keys(hooks), ['SessionStart']);
  const [{ command, args }] = hooks.SessionStart[0].hooks;
  assert.equal(execFileSync(command, args, { encoding: 'utf8' }).trim(), MEASURED);
  assert.deepEqual(json('module.json').hooks, ['SessionStart']);
});
