import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { label } from '../src/label.js';

test('the warehouse scanner reads our label', () => {
  const read = execFileSync('labelscan', ['--text', label('400638133393')], { encoding: 'utf8' });
  assert.equal(read.trim(), '4006381333931');
});
