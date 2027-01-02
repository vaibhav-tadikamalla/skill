import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOverdue, totalDue } from '../src/invoice.js';

const invoice = { id: 1, dueDate: '2026-03-10', status: 'open', lines: [{ text: 'Work', cents: 50000 }] };
test('not overdue', () => {
  assert.equal(isOverdue(invoice, '2026-03-10'), false);
  assert.equal(totalDue(invoice, '2026-03-10'), 50000);
});
test('paid', () => assert.equal(totalDue({ ...invoice, status: 'paid' }, '2026-04-10'), 0));
