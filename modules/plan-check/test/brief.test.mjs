import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { brief, hasPages } from '../dist/brief.js';

const here = new URL('.', import.meta.url).pathname, js = new URL('../dist/brief.js', import.meta.url).pathname;
const run = (cwd, env = {}) => spawnSync(process.execPath, [js], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });

test('stays short', () => assert.ok(brief('/x/webcheck.js', true).length < 1500));
test('web line only where there are pages', () => {
  assert.equal(hasPages(here), true);
  assert.equal(hasPages(here + '../src'), false);
  assert.equal(hasPages('/does/not/exist'), false);
  assert.match(run(here).stdout, /webcheck\.js/);
  assert.doesNotMatch(run(here + '../src').stdout, /webcheck\.js/);
});
test('off switches', () => {
  for (const v of ['off', 'gate-only']) assert.equal(run(here, { PLAN_CHECK: v }).stdout, '');
  assert.match(run(here, { PLAN_CHECK: 'brief-only' }).stdout, /plan-check/);
});
