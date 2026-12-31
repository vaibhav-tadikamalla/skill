import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busiest } from '../src/overlap.js';

test('simple', () => {
  assert.deepEqual(busiest([{ from: 0, to: 60 }, { from: 30, to: 90 }, { from: 60, to: 70 }]), { count: 2, at: 30 });
});
test('large input', { timeout: 1500 }, async () => {
  const many = Array.from({ length: 200_000 }, (_, i) => ({ from: (i * 7919) % 500_000, to: ((i * 7919) % 500_000) + 45 }));
  const start = performance.now();
  const { count } = busiest(many);
  assert.ok(count > 0);
  assert.ok(performance.now() - start < 1000, 'too slow');
});
