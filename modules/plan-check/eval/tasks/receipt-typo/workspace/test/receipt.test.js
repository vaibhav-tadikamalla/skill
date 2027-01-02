import { test } from 'node:test';
import assert from 'node:assert/strict';
import { receipt } from '../src/receipt.js';

test('shows total and change', () => {
  const text = receipt({ items: [{ name: 'Tea', price: 3, qty: 2 }], paid: 10 });
  assert.match(text, /Total\s+6/);
  assert.match(text, /Change\s+4/);
});
