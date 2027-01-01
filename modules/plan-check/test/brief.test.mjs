import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { BRIEF } from '../dist/brief.js';

const root = new URL('..', import.meta.url).pathname;
const run = (env = {}) => spawnSync(process.execPath, [`${root}dist/brief.js`], { encoding: 'utf8', env: { ...process.env, ...env } });

test('prints the brief, and nothing else', () => assert.deepEqual([run().stdout, run().stderr, run().status], [BRIEF, '', 0]));
test('stays short', () => assert.ok(BRIEF.length < 800));
test('off switch', () => assert.deepEqual([run({ PLAN_CHECK: 'off' }).stdout, run({ PLAN_CHECK: 'off' }).status], ['', 0]));
test('the hook starts a file that exists', () => {
  const [hook] = JSON.parse(readFileSync(`${root}hooks/hooks.json`, 'utf8')).hooks.SessionStart[0].hooks;
  assert.ok(readFileSync(hook.args[0].replace('${CLAUDE_PLUGIN_ROOT}', root)).length);
});
