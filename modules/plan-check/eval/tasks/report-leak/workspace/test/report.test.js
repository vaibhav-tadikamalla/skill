import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthlyReport } from '../src/report.js';

test('report', () => {
  assert.equal(monthlyReport('2026-03'), '1 Bo 8.00\n3 Ada 12.00\nTOTAL  20.00');
});
