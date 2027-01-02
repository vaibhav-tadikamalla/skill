import { test } from 'node:test';
import assert from 'node:assert/strict';
import { common } from '../src/common.js';

test('small lists', () => {
  assert.equal(common(['a', 'b', 'c', 'd'], ['b', 'd']), 2);
  assert.equal(common(['a'], []), 0);
});
test('two big exports while the user waits', () => {
  let s = 1;
  const list = () => Array.from({ length: 40000 }, () => `line ${(s = (s * 48271) % 2147483647) % 900}`);
  const a = list(), b = list();
  const start = performance.now();
  common(a, b);
  const ms = performance.now() - start;
  assert.ok(ms < 900, `took ${Math.round(ms)} ms`);
});
